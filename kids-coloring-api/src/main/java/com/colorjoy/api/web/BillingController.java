package com.colorjoy.api.web;

import com.colorjoy.api.domain.Subscription;
import com.colorjoy.api.service.PaddleBillingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/billing")
public class BillingController {
    private final PaddleBillingService billingService;

    public BillingController(PaddleBillingService billingService) {
        this.billingService = billingService;
    }

    public record CheckoutRequest(String plan) {}
    public record DevSimulateRequest(String plan, boolean active) {}

    @PostMapping("/checkout")
    public Map<String, Object> createCheckout(@RequestBody CheckoutRequest body, Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        return billingService.createCheckoutPayload(userId, body.plan());
    }

    @PostMapping("/portal")
    public Map<String, String> createPortal(Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        return Map.of("url", billingService.createPortalUrl(userId));
    }

    @PostMapping("/webhook")
    public ResponseEntity<Void> paddleWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "Paddle-Signature", required = false) String sigHeader
    ) {
        billingService.handleWebhook(rawPayload, sigHeader);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/dev-simulate")
    public Subscription simulateForDev(@RequestBody DevSimulateRequest body, Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        return billingService.simulateSubscription(userId, body.plan(), body.active());
    }
}