package com.example.timesheet.api;

import com.example.timesheet.persistence.User;
import com.example.timesheet.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    @Autowired
    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<?> list() {
        List<User> users = userService.findAll();
        List<UserResponse> result = users.stream()
                .map(u -> new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive()))
                .toList();
        return ResponseEntity.ok(result);
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody UserCreateRequest req) {
        try {
            User u = userService.create(req.getName(), req.getEmail(), req.getRole(), req.getPassword());
            return ResponseEntity.status(201).body(new UserResponse(
                    u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive()
            ));
        } catch (RuntimeException e) {
            if ("Email sudah terdaftar".equals(e.getMessage())) {
                return ResponseEntity.status(409).body(Map.of(
                        "status", 409,
                        "error", "Conflict",
                        "message", "Email sudah terdaftar"
                ));
            }
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400,
                    "error", "Bad Request",
                    "message", e.getMessage()
            ));
        }
    }

    @PatchMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody UserUpdateRequest req) {
        try {
            User u = userService.update(id, req.getName(), req.getRole(), req.getActive());
            return ResponseEntity.ok(new UserResponse(
                    u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive()
            ));
        } catch (RuntimeException e) {
            if ("User tidak ditemukan".equals(e.getMessage())) {
                return ResponseEntity.status(404).body(Map.of(
                        "status", 404,
                        "error", "Not Found",
                        "message", "User tidak ditemukan"
                ));
            }
            return ResponseEntity.badRequest().body(Map.of(
                    "status", 400,
                    "error", "Bad Request",
                    "message", e.getMessage()
            ));
        }
    }
}