package com.colorjoy.api.service;

import com.colorjoy.api.domain.ColoringPage;
import com.colorjoy.api.domain.Subscription;
import com.colorjoy.api.repository.SubscriptionRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class EntitlementService {
    private final SubscriptionRepository subscriptionRepo;

    public EntitlementService(SubscriptionRepository subscriptionRepo) {
        this.subscriptionRepo = subscriptionRepo;
    }

    public boolean hasActiveSubscription(UUID userId) {
        if (userId == null) return false;
        return subscriptionRepo.findByUserId(userId)
                .map(this::isSubscriptionValid)
                .orElse(false);
    }

    public boolean canAccessPage(UUID userId, ColoringPage page) {
        if (page.isFreeSample()) return true;
        return hasActiveSubscription(userId);
    }

    public boolean canDownloadBookPdf(UUID userId) {
        return hasActiveSubscription(userId);
    }

    private boolean isSubscriptionValid(Subscription sub) {
        if (!"ACTIVE".equalsIgnoreCase(sub.getStatus())
                && !"TRIALING".equalsIgnoreCase(sub.getStatus())) return false;
        return sub.getCurrentPeriodEnd() == null || sub.getCurrentPeriodEnd().isAfter(Instant.now());
    }
}
