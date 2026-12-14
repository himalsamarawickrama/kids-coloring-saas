package com.colorjoy.api.web;

import com.colorjoy.api.service.PaddleBillingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/webhooks/paddle", "/api/billing/webhook"})
public class PaddleWebhookController {
    private final PaddleBillingService billingService;

    public PaddleWebhookController(PaddleBillingService billingService) {
        this.billingService = billingService;
    }

    @PostMapping
    public ResponseEntity<Void> receive(
            @RequestBody String rawPayload,
            @RequestHeader(value = "Paddle-Signature", required = false) String signature
    ) {
        billingService.handleWebhook(rawPayload, signature);
        return ResponseEntity.ok().build();
    }
}
