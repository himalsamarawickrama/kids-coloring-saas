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

        String normalizedPlan = "YEARLY".equalsIgnoreCase(plan) ? "YEARLY" : "MONTHLY";
        String priceId = "YEARLY".equals(normalizedPlan) ? yearlyPriceId : monthlyPriceId;
        boolean isDemo = apiKey.contains("placeholder") || priceId.startsWith("pri_monthly_") || priceId.startsWith("pri_yearly_");

        return Map.of(
                "mode", isDemo ? "demo" : "paddle",
                "environment", environment,
                "priceId", priceId,
                "customerEmail", user.getEmail(),
                "customData", Map.of(
                        "user_id", user.getId().toString(),
                        "plan", normalizedPlan
                ),
                "successUrl", frontendUrl + "/library?checkout=success"
        );
    }

    public String createPortalUrl(UUID userId) {
        Subscription sub = subRepo.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No subscription found"));

        if (sub.getStripeCustomerId() == null
                || sub.getStripeCustomerId().startsWith("pdl_cus_demo_")
                || apiKey.contains("placeholder")) {
            return frontendUrl + "/pricing";
        }

        try {
            JsonNode res = paddleClient().post()
                    .uri("/customers/{customerId}/portal-sessions", sub.getStripeCustomerId())
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of())
                    .retrieve()
                    .body(JsonNode.class);

            String url = res != null
                    ? res.path("data").path("urls").path("general").path("overview").asText("")
                    : "";
            return url.isBlank() ? frontendUrl + "/pricing" : url;
        } catch (Exception e) {
            return frontendUrl + "/pricing";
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

            // Idempotency guard
            if (webhookRepo.existsById(eventId)) {
                return;
            }
            webhookRepo.save(new ProcessedWebhookEvent(eventId, eventType));

            if (!eventType.startsWith("subscription.")) {
                return;
            }

            JsonNode data = root.path("data");
            String subscriptionId = data.path("id").asText();
            String customerId = data.path("customer_id").asText();
            String statusRaw = data.path("status").asText();
            String nextBilledAt = data.path("next_billed_at").asText("");
            JsonNode customData = data.path("custom_data");

            String userIdStr = customData.path("user_id").asText("");
            String plan = customData.path("plan").asText("MONTHLY");

            boolean isActive = "active".equalsIgnoreCase(statusRaw) || "trialing".equalsIgnoreCase(statusRaw);
            Instant periodEnd = !nextBilledAt.isBlank()
                    ? Instant.parse(nextBilledAt)
                    : Instant.now().plus("YEARLY".equalsIgnoreCase(plan) ? 365 : 31, ChronoUnit.DAYS);

            if (!userIdStr.isBlank()) {
                upsertSubscription(
                        UUID.fromString(userIdStr),
                        customerId,
                        subscriptionId,
                        plan,
                        isActive ? "ACTIVE" : "CANCELED",
                        periodEnd
                );
            } else {
                subRepo.findByStripeSubscriptionId(subscriptionId)
                        .or(() -> subRepo.findByStripeCustomerId(customerId))
                        .ifPresent(existing -> {
                            existing.setStatus(isActive ? "ACTIVE" : "CANCELED");
                            existing.setCurrentPeriodEnd(periodEnd);
                            existing.setUpdatedAt(Instant.now());
                            subRepo.save(existing);
                        });
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Paddle webhook payload");
        }
    }

    private void verifyPaddleSignature(String rawPayload, String header) {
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

    @Transactional
    public Subscription simulateSubscription(UUID userId, String plan, boolean active) {
        String normalizedPlan = "YEARLY".equalsIgnoreCase(plan) ? "YEARLY" : "MONTHLY";
        return upsertSubscription(
                userId,
                "pdl_cus_demo_" + userId.toString().substring(0, 8),
                "sub_demo_" + userId.toString().substring(0, 8),
                normalizedPlan,
                active ? "ACTIVE" : "CANCELED",
                active ? Instant.now().plus("YEARLY".equals(normalizedPlan) ? 365 : 31, ChronoUnit.DAYS) : Instant.now()
        );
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
        sub.setStripeCustomerId(customerId);
        sub.setStripeSubscriptionId(subscriptionId);
        sub.setPlan(plan);
        sub.setStatus(status);
        sub.setCurrentPeriodEnd(periodEnd);
        sub.setUpdatedAt(Instant.now());
        return subRepo.save(sub);
    }
}