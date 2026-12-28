package com.insurance.exception;

/**
 * Thrown when a requested customer, policy, policy type, or claim doesn't exist.
 * Mapped to HTTP 404 by {@link GlobalExceptionHandler}.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
