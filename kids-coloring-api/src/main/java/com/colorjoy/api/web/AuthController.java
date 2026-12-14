package com.colorjoy.api.web;

import com.colorjoy.api.domain.RefreshToken;
import com.colorjoy.api.domain.Subscription;
import com.colorjoy.api.domain.UserAccount;
import com.colorjoy.api.repository.RefreshTokenRepository;
import com.colorjoy.api.repository.SubscriptionRepository;
import com.colorjoy.api.repository.UserAccountRepository;
import com.colorjoy.api.security.JwtService;
import com.colorjoy.api.service.EntitlementService;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final String REFRESH_COOKIE = "cj_refresh";

    private final UserAccountRepository userRepo;
    private final RefreshTokenRepository refreshRepo;
    private final SubscriptionRepository subscriptionRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EntitlementService entitlementService;
    private final long refreshTtlDays;
    private final String googleClientId;
    private final RestClient restClient = RestClient.create();

    public AuthController(
            UserAccountRepository userRepo,
            RefreshTokenRepository refreshRepo,
            SubscriptionRepository subscriptionRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            EntitlementService entitlementService,
            @Value("${app.jwt.refresh-ttl-days}") long refreshTtlDays,
            @Value("${app.google.client-id:}") String googleClientId
    ) {
        this.userRepo = userRepo;
        this.refreshRepo = refreshRepo;
        this.subscriptionRepo = subscriptionRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.entitlementService = entitlementService;
        this.refreshTtlDays = refreshTtlDays;
        this.googleClientId = googleClientId;
    }

    public record AuthRequest(
            @Email @NotBlank String email,
            @NotBlank @Size(min = 8, max = 100) String password
    ) {}

    public record GoogleAuthRequest(@NotBlank String credential) {}

    public record AuthResponse(
            String accessToken,
            UUID userId,
            String email,
            String role,
            boolean subscribed,
            String subscriptionStatus,
            String plan
    ) {}

    public record UserProfileResponse(
            UUID userId,
            String email,
            String role,
            String subscriptionStatus,
            String plan
    ) {}

    @GetMapping("/me")
    public UserProfileResponse getCurrentProfile(Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        UserAccount user = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return profileFor(user);
    }

    @PostMapping("/register")
    @Transactional
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody AuthRequest body, HttpServletResponse res) {
        if (userRepo.findByEmailIgnoreCase(body.email()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        UserAccount user = new UserAccount();
        user.setId(UUID.randomUUID());
        user.setEmail(body.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(body.password()));
        user.setRole("PARENT");
        userRepo.save(user);

        return issueTokens(user, UUID.randomUUID(), res);
    }

    @PostMapping("/login")
    @Transactional
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest body, HttpServletResponse res) {
        UserAccount user = userRepo.findByEmailIgnoreCase(body.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));

        if (!passwordEncoder.matches(body.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        return issueTokens(user, UUID.randomUUID(), res);
    }

    @PostMapping("/google")
    @Transactional
    public ResponseEntity<AuthResponse> loginWithGoogle(@Valid @RequestBody GoogleAuthRequest body, HttpServletResponse res) {
        JsonNode payload;
        try {
            payload = restClient.get()
                    .uri("https://oauth2.googleapis.com/tokeninfo?id_token={token}", body.credential())
                    .retrieve()
                    .body(JsonNode.class);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid Google token");
        }

        if (payload == null || !payload.path("email_verified").asBoolean(false)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Unverified Google email");
        }

        if (!googleClientId.isBlank() && !"YOUR_GOOGLE_CLIENT_ID".equals(googleClientId)) {
            String aud = payload.path("aud").asText();
            if (!googleClientId.equals(aud)) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google Client ID mismatch");
            }
        }

        String email = payload.path("email").asText().trim().toLowerCase();
        UserAccount user = userRepo.findByEmailIgnoreCase(email).orElseGet(() -> {
            UserAccount created = new UserAccount();
            created.setId(UUID.randomUUID());
            created.setEmail(email);
            created.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            created.setRole("PARENT");
            return userRepo.save(created);
        });

        return issueTokens(user, UUID.randomUUID(), res);
    }

    @PostMapping("/refresh")
    @Transactional
    public ResponseEntity<AuthResponse> refresh(HttpServletRequest req, HttpServletResponse res) {
        String rawToken = extractCookie(req, REFRESH_COOKIE);
        if (rawToken == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing refresh token");
        }
        RefreshToken existing = refreshRepo.findByTokenHash(sha256(rawToken))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));

        if (existing.isRevoked() || existing.getExpiresAt().isBefore(Instant.now())) {
            refreshRepo.revokeFamily(existing.getFamilyId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired or reused");
        }

        existing.setRevoked(true);
        refreshRepo.save(existing);

        UserAccount user = userRepo.findById(existing.getUserId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        return issueTokens(user, existing.getFamilyId(), res);
    }

    @PostMapping("/logout")
    @Transactional
    public ResponseEntity<Void> logout(HttpServletRequest req, HttpServletResponse res) {
        String rawToken = extractCookie(req, REFRESH_COOKIE);
        if (rawToken != null) {
            refreshRepo.findByTokenHash(sha256(rawToken))
                    .ifPresent(rt -> refreshRepo.revokeFamily(rt.getFamilyId()));
        }
        ResponseCookie cleared = ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(false)
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(0)
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
        return ResponseEntity.noContent().build();
    }

    private ResponseEntity<AuthResponse> issueTokens(UserAccount user, UUID familyId, HttpServletResponse res) {
        String accessToken = jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole());

        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        String rawRefresh = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        RefreshToken rt = new RefreshToken();
        rt.setId(UUID.randomUUID());
        rt.setUserId(user.getId());
        rt.setFamilyId(familyId);
        rt.setTokenHash(sha256(rawRefresh));
        rt.setExpiresAt(Instant.now().plus(refreshTtlDays, ChronoUnit.DAYS));
        refreshRepo.save(rt);

        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE, rawRefresh)
                .httpOnly(true)
                .secure(false)
                .sameSite("Lax")
                .path("/api/auth")
                .maxAge(Duration.ofDays(refreshTtlDays))
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());

        UserProfileResponse profile = profileFor(user);
        boolean subscribed = entitlementService.hasActiveSubscription(user.getId());
        return ResponseEntity.ok(new AuthResponse(
                accessToken,
                user.getId(),
                user.getEmail(),
                user.getRole(),
                subscribed,
                profile.subscriptionStatus(),
                profile.plan()
        ));
    }

    private UserProfileResponse profileFor(UserAccount user) {
        Subscription subscription = subscriptionRepo.findByUserId(user.getId()).orElse(null);
        return new UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getRole(),
                subscription == null ? "NONE" : subscription.getStatus(),
                subscription == null ? null : subscription.getPlan()
        );
    }

    private String extractCookie(HttpServletRequest req, String name) {
        if (req.getCookies() == null) return null;
        return Arrays.stream(req.getCookies())
                .filter(c -> name.equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElse(null);
    }

    private String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}