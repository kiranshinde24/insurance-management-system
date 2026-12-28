package com.insurance.config;

import jakarta.annotation.PostConstruct;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class EnvironmentVariableValidator {

    private final Environment environment;

    public EnvironmentVariableValidator(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    void validate() {
        if (environment.matchesProfiles("test")) return;

        List<String> required = List.of(
                "DB_URL", "DB_USERNAME", "DB_PASSWORD", "JWT_SECRET",
                "CORS_ALLOWED_ORIGINS", "ADMIN_USERNAME", "ADMIN_PASSWORD");

        List<String> missing = required.stream()
                .filter(name -> {
                    String value = System.getenv(name);
                    return value == null || value.isBlank();
                })
                .toList();

        if (!missing.isEmpty()) {
            throw new IllegalStateException(
                    "Missing required environment variable(s): " + String.join(", ", missing)
                            + ". Set them in PowerShell before starting the backend.");
        }
    }
}
