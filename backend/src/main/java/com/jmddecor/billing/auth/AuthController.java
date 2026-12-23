package com.jmddecor.billing.auth;

import com.jmddecor.billing.common.ResourceNotFoundException;
import com.jmddecor.billing.security.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@Valid @RequestBody LoginRequest req) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getUsername().trim(), req.getPassword()));

        User user = userRepository.findByUsername(req.getUsername().trim())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String role = (user.getRole() == null || user.getRole().isBlank()) ? "USER" : user.getRole().toUpperCase();
        String token = jwtService.generateToken(user.getUsername(), role);

        return ResponseEntity.ok(Map.of(
                "token", token,
                "username", user.getUsername(),
                "role", role,
                "id", user.getId()
        ));
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<User> register(@Valid @RequestBody RegisterRequest req, Principal principal) {
        String username = req.getUsername().trim();
        if (userRepository.existsByUsername(username)) {
            throw new IllegalArgumentException("Username '" + username + "' is already taken");
        }
        String role = (req.getRole() == null || req.getRole().isBlank()) ? "USER" : req.getRole().toUpperCase();
        if (!role.equals("ADMIN") && !role.equals("USER")) {
            throw new IllegalArgumentException("Role must be ADMIN or USER");
        }
        User saved = userRepository.save(User.builder()
                .username(username)
                .password(passwordEncoder.encode(req.getPassword()))
                .role(role)
                .createdBy(principal != null ? principal.getName() : "ADMIN")
                .build());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public List<User> listUsers() {
        return userRepository.findAll();
    }

    @DeleteMapping("/users/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteUser(@PathVariable String id, Principal principal) {
        User target = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        if (principal != null && target.getUsername().equalsIgnoreCase(principal.getName())) {
            throw new IllegalArgumentException("You cannot delete your own active account");
        }
        userRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/verify-password")
    public ResponseEntity<Map<String, Boolean>> verifyPassword(@RequestBody Map<String, String> payload, Principal principal) {
        String password = payload.get("password");
        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException("Password is required");
        }
        User user = userRepository.findByUsername(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        boolean ok = passwordEncoder.matches(password, user.getPassword());
        if (!ok) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("success", false));
        }
        return ResponseEntity.ok(Map.of("success", true));
    }

    @PutMapping("/me")
    public ResponseEntity<Map<String, Object>> updateMe(@Valid @RequestBody UpdateProfileRequest req, Principal principal) {
        User user = userRepository.findByUsername(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("success", false, "message", "Incorrect current password"));
        }

        if (req.getUsername() != null && !req.getUsername().isBlank()) {
            String nextName = req.getUsername().trim();
            if (!nextName.equals(user.getUsername())) {
                if (userRepository.existsByUsername(nextName)) {
                    throw new IllegalArgumentException("Username '" + nextName + "' is already taken");
                }
                user.setUsername(nextName);
            }
        }
        if (req.getNewPassword() != null && !req.getNewPassword().isBlank()) {
            if (req.getNewPassword().length() < 6) {
                throw new IllegalArgumentException("New password must be at least 6 characters");
            }
            user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        }

        User saved = userRepository.save(user);
        // Issue fresh token so username changes do not break active session
        String role = (saved.getRole() == null || saved.getRole().isBlank()) ? "USER" : saved.getRole().toUpperCase();
        String token = jwtService.generateToken(saved.getUsername(), role);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Profile updated",
                "username", saved.getUsername(),
                "role", role,
                "token", token
        ));
    }

    @Data
    public static class LoginRequest {
        @NotBlank
        private String username;
        @NotBlank
        private String password;
    }

    @Data
    public static class RegisterRequest {
        @NotBlank
        @Size(min = 3, max = 50)
        private String username;
        @NotBlank
        @Size(min = 6, max = 100)
        private String password;
        private String role;
    }

    @Data
    public static class UpdateProfileRequest {
        private String username;
        @NotBlank
        private String currentPassword;
        private String newPassword;
    }
}
