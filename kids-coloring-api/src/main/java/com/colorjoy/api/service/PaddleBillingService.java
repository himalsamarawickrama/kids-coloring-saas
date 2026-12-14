package com.colorjoy.api.service;

import com.colorjoy.api.domain.ProcessedWebhookEvent;
import com.colorjoy.api.domain.Subscription;
import com.colorjoy.api.domain.UserAccount;
import com.colorjoy.api.repository.ProcessedWebhookEventRepository;
import com.colorjoy.api.repository.SubscriptionRepository;
import com.colorjoy.api.repository.UserAccountRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class PaddleBillingService {
    private final UserAccountRepository userRepo;
    private final SubscriptionRepository subRepo;
    private final ProcessedWebhookEventRepository webhookRepo;
    private final ObjectMapper objectMapper;

    @Value("${app.paddle.environment:sandbox}")
    private String environment;

    @Value("${app.paddle.api-key}")
    private String apiKey;

    @Value("${app.paddle.webhook-secret}")
    private String webhookSecret;

    @Value("${app.paddle.monthly-price-id}")
    private String monthlyPriceId;

    @Value("${app.paddle.yearly-price-id}")
    private String yearlyPriceId;

    @Value("${app.frontend-url}")
    private String frontendUrl;

    public PaddleBillingService(
            UserAccountRepository userRepo,
            SubscriptionRepository subRepo,
            ProcessedWebhookEventRepository webhookRepo,
            ObjectMapper objectMapper
    ) {
        this.userRepo = userRepo;
        this.subRepo = subRepo;
        this.webhookRepo = webhookRepo;
        this.objectMapper = objectMapper;
    }

    private RestClient paddleClient() {
        String baseUrl = "production".equalsIgnoreCase(environment)
                ? "https://api.paddle.com"
                : "https://sandbox-api.paddle.com";
        return RestClient.create(baseUrl);
    }

    public Map<String, Object> createCheckoutPayload(UUID userId, String plan) {
        UserAccount user = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        String normalizedPlan = normalizePlan(plan);
        String priceId = "YEARLY".equals(normalizedPlan) ? yearlyPriceId : monthlyPriceId;

        return Map.of(
                "mode", "paddle",
                "environment", environment,
                "priceId", priceId,
                "customerEmail", user.getEmail(),
                "customData", Map.of(
                        "userId", user.getId().toString(),
                        "plan", normalizedPlan
                ),
                "successUrl", frontendUrl + "/library?checkout=success"
        );
    }

    public String createPortalUrl(UUID userId) {
        Subscription sub = subRepo.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No subscription found"));

        if (sub.getPaddleCustomerId() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No Paddle customer is linked to this subscription");
        }
        requireApiKey();

        try {
            JsonNode res = paddleClient().post()
                    .uri("/customers/{customerId}/portal-sessions", sub.getPaddleCustomerId())
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of())
                    .retrieve()
                    .body(JsonNode.class);

            String url = res != null
                    ? res.path("data").path("urls").path("general").path("overview").asText("")
                    : "";
            if (url.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Paddle returned no billing portal URL");
            }
            return url;
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unable to create Paddle billing portal session");
        }
    }

    @Transactional
    public void handleWebhook(String rawPayload, String paddleSignature) {
        verifyPaddleSignature(rawPayload, paddleSignature);

        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            String eventId = root.path("event_id").asText();
            String eventType = root.path("event_type").asText();

            if (eventId.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing event_id");
            }

            if (webhookRepo.existsById(eventId)) {
                return;
            }

            if (eventType.startsWith("subscription.")) {
                JsonNode data = root.path("data");
                String subscriptionId = data.path("id").asText("");
                String customerId = data.path("customer_id").asText("");
                String status = resolveStatus(eventType, data.path("status").asText(""));

                if (status != null) {
                    if (subscriptionId.isBlank()) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing Paddle subscription ID");
                    }

                    Subscription existing = subRepo.findByPaddleSubscriptionId(subscriptionId)
                            .or(() -> customerId.isBlank()
                                    ? Optional.empty()
                                    : subRepo.findByPaddleCustomerId(customerId))
                            .orElse(null);
                    String plan = resolvePlan(data, existing);
                    UUID userId = resolveUserId(data, existing);
                    Instant periodEnd = resolvePeriodEnd(data, existing, plan, status);
                    upsertSubscription(userId, customerId, subscriptionId, plan, status, periodEnd);
                }
            }

            webhookRepo.save(new ProcessedWebhookEvent(eventId, eventType));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Paddle webhook payload");
        }
    }

    private void verifyPaddleSignature(String rawPayload, String header) {
        if (webhookSecret == null || webhookSecret.isBlank() || webhookSecret.contains("placeholder")) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Paddle webhook secret is not configured");
        }
        if (header == null || header.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing Paddle-Signature header");
        }
        String ts = null;
        String h1 = null;
        for (String part : header.split(";")) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length == 2) {
                if ("ts".equals(kv[0])) ts = kv[1];
                if ("h1".equals(kv[0])) h1 = kv[1];
            }
        }
        if (ts == null || h1 == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed Paddle-Signature header");
        }

        try {
            String signedPayload = ts + ":" + rawPayload;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(mac.doFinal(signedPayload.getBytes(StandardCharsets.UTF_8)));

            if (!MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    h1.getBytes(StandardCharsets.UTF_8))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Paddle signature");
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Signature verification failed");
        }
    }

    private UUID resolveUserId(JsonNode data, Subscription existing) {
        JsonNode customData = data.path("custom_data");
        String userIdValue = customData.path("userId").asText(customData.path("user_id").asText(""));
        if (!userIdValue.isBlank()) {
            try {
                UUID userId = UUID.fromString(userIdValue);
                if (userRepo.existsById(userId)) return userId;
            } catch (IllegalArgumentException e) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Paddle custom_data.userId");
            }
        }

        String email = data.path("customer").path("email").asText("");
        if (email.isBlank()) email = data.path("customer_email").asText("");
        if (email.isBlank()) email = data.path("billing_details").path("email").asText("");
        if (email.isBlank()) email = data.path("email").asText("");
        if (!email.isBlank()) {
            Optional<UserAccount> user = userRepo.findByEmailIgnoreCase(email.trim());
            if (user.isPresent()) return user.get().getId();
        }

        if (existing != null) return existing.getUserId();
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to match Paddle subscription to a user");
    }

    private String resolvePlan(JsonNode data, Subscription existing) {
        JsonNode items = data.path("items");
        if (items.isArray()) {
            for (JsonNode item : items) {
                String priceId = item.path("price").path("id").asText(item.path("price_id").asText(""));
                if (monthlyPriceId.equals(priceId)) return "MONTHLY";
                if (yearlyPriceId.equals(priceId)) return "YEARLY";
            }
        }

        String customPlan = data.path("custom_data").path("plan").asText("");
        if ("MONTHLY".equalsIgnoreCase(customPlan) || "YEARLY".equalsIgnoreCase(customPlan)) {
            return customPlan.toUpperCase();
        }
        if (existing != null) return normalizePlan(existing.getPlan());
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unable to determine Paddle subscription plan");
    }

    private String resolveStatus(String eventType, String statusRaw) {
        return switch (eventType) {
            case "subscription.activated" -> "ACTIVE";
            case "subscription.trialing" -> "TRIALING";
            case "subscription.canceled" -> "CANCELED";
            case "subscription.updated" -> {
                if ("active".equalsIgnoreCase(statusRaw)) yield "ACTIVE";
                if ("trialing".equalsIgnoreCase(statusRaw)) yield "TRIALING";
                if ("canceled".equalsIgnoreCase(statusRaw)) yield "CANCELED";
                yield "CANCELED";
            }
            default -> null;
        };
    }

    private Instant resolvePeriodEnd(JsonNode data, Subscription existing, String plan, String status) {
        String endAt = data.path("current_billing_period").path("ends_at").asText("");
        if (endAt.isBlank()) endAt = data.path("next_billed_at").asText("");
        if (!endAt.isBlank()) return Instant.parse(endAt);
        if (existing != null && existing.getCurrentPeriodEnd() != null) return existing.getCurrentPeriodEnd();
        if ("CANCELED".equals(status)) return Instant.now();
        return Instant.now().plus("YEARLY".equals(plan) ? 365 : 31, ChronoUnit.DAYS);
    }

    private String normalizePlan(String plan) {
        if ("YEARLY".equalsIgnoreCase(plan)) return "YEARLY";
        if ("MONTHLY".equalsIgnoreCase(plan)) return "MONTHLY";
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported subscription plan");
    }

    private void requireApiKey() {
        if (apiKey == null || apiKey.isBlank() || apiKey.contains("placeholder")) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Paddle API key is not configured");
        }
    }

    private Subscription upsertSubscription(
            UUID userId,
            String customerId,
            String subscriptionId,
            String plan,
            String status,
            Instant periodEnd
    ) {
        Subscription sub = subRepo.findByUserId(userId).orElseGet(() -> {
            Subscription created = new Subscription();
            created.setId(UUID.randomUUID());
            created.setUserId(userId);
            return created;
        });
        sub.setPaddleCustomerId(customerId);
        sub.setPaddleSubscriptionId(subscriptionId);
        sub.setPlan(plan);
        sub.setStatus(status);
        sub.setCurrentPeriodEnd(periodEnd);
        sub.setUpdatedAt(Instant.now());
        return subRepo.save(sub);
    }
}