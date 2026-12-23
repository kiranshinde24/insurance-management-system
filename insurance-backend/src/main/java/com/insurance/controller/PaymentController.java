package com.insurance.controller;

import com.insurance.dto.PaymentDTO;
import com.insurance.service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService service;

    public PaymentController(PaymentService service) {
        this.service = service;
    }

    // ========== ADMIN ==========

    @GetMapping("/admin/payments")
    public List<PaymentDTO> adminGetAll(@RequestParam(required = false) String mode) {
        List<PaymentDTO> list = service.getAll();
        if (mode != null && !mode.isBlank()) {
            list = list.stream().filter(p -> mode.equals(p.getMode())).toList();
        }
        return list;
    }

    @PostMapping("/admin/payments")
    public ResponseEntity<?> adminCreate(@Valid @RequestBody PaymentDTO dto) {
        return ResponseEntity.ok(service.create(dto));
    }

    // ========== CUSTOMER ==========

    @GetMapping("/customer/payments")
    public List<PaymentDTO> customerPayments(Authentication auth) {
        Integer custId = (Integer) auth.getCredentials();
        return service.getByCustomerId(custId);
    }

    @PostMapping("/customer/payments")
    public ResponseEntity<?> customerCreate(@Valid @RequestBody PaymentDTO dto, Authentication auth) {
        return ResponseEntity.ok(service.create(dto));
    }

    // ========== AGENT ==========

    @GetMapping("/agent/payments")
    public List<PaymentDTO> agentPayments(Authentication auth) {
        Integer agentId = (Integer) auth.getCredentials();
        return service.getByAgentId(agentId);
    }

}
