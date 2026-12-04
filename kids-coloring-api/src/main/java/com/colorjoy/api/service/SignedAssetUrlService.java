package com.colorjoy.api.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;

@Service
public class SignedAssetUrlService {
    private final String cdnBaseUrl;
    private final String signingSecret;
    private final long ttlSeconds;

    public SignedAssetUrlService(
            @Value("${app.storage.cdn-base-url}") String cdnBaseUrl,
            @Value("${app.storage.signing-secret}") String signingSecret,
            @Value("${app.storage.signed-url-ttl-seconds}") long ttlSeconds
    ) {
        this.cdnBaseUrl = cdnBaseUrl;
        this.signingSecret = signingSecret;
        this.ttlSeconds = ttlSeconds;
    }

    public String generateSignedUrl(String assetKey) {
        long expires = Instant.now().plusSeconds(ttlSeconds).getEpochSecond();
        String payload = assetKey + ":" + expires;
        String sig = hmacSha256(payload);
        return String.format("%s/%s?expires=%d&sig=%s", cdnBaseUrl, assetKey, expires, sig);
    }

    private String hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(signingSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign asset URL", e);
        }
    }
}
