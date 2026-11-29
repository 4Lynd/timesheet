package com.example.timesheet.api;

import com.fasterxml.jackson.databind.JsonMappingException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.format.DateTimeParseException;

import java.util.HashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fieldErrors = new HashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            fieldErrors.put(error.getField(), error.getDefaultMessage());
        }
        Map<String, Object> body = new HashMap<>();
        body.put("status", 400);
        body.put("error", "Bad Request");
        body.put("message", "Validasi gagal");
        body.put("fieldErrors", fieldErrors);
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handleAccessDenied(AccessDeniedException ex) {
        return ResponseEntity.status(403).body(Map.of(
                "status", 403,
                "error", "Forbidden",
                "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<?> handleUnreadableBody(HttpMessageNotReadableException ex) {
        Map<String, Object> body = new HashMap<>();
        body.put("status", 400);
        body.put("error", "Bad Request");
        body.put("message", "Format request tidak valid");

        Throwable cause = ex.getMostSpecificCause();
        if (cause instanceof JsonMappingException mappingException) {
            boolean durationError = mappingException.getPath().stream()
                    .anyMatch(reference -> "durationMinutes".equals(reference.getFieldName()));
            if (durationError) {
                String message = "Durasi harus bilangan bulat positif";
                body.put("message", message);
                body.put("fieldErrors", Map.of("durationMinutes", message));
            }
        }
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler({DateTimeParseException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<?> handleInvalidParameter(Exception ex) {
        return ResponseEntity.badRequest().body(Map.of(
                "status", 400,
                "error", "Bad Request",
                "message", "Format tanggal atau parameter tidak valid"
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleIllegalArgument(IllegalArgumentException ex) {
        Map<String, Object> body = new HashMap<>();
        body.put("status", 400);
        body.put("error", "Bad Request");
        body.put("message", ex.getMessage());

        // Add fieldErrors for duration-related errors
        if (ex.getMessage() != null && ex.getMessage().contains("Durasi")) {
            Map<String, String> fieldErrors = new HashMap<>();
            fieldErrors.put("durationMinutes", ex.getMessage());
            body.put("fieldErrors", fieldErrors);
        }
        if (ex.getMessage() != null && ex.getMessage().contains("Aktivitas")) {
            Map<String, String> fieldErrors = new HashMap<>();
            fieldErrors.put("activity", ex.getMessage());
            body.put("fieldErrors", fieldErrors);
        }

        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<?> handleRuntime(RuntimeException ex) {
        String msg = ex.getMessage();
        Map<String, Object> body = new HashMap<>();

        if ("Email sudah terdaftar".equals(msg)) {
            body.put("status", 409);
            body.put("error", "Conflict");
            body.put("message", "Email sudah terdaftar");
            return ResponseEntity.status(409).body(body);
        }
        if ("User tidak ditemukan".equals(msg)) {
            body.put("status", 404);
            body.put("error", "Not Found");
            body.put("message", "User tidak ditemukan");
            return ResponseEntity.status(404).body(body);
        }
        if ("Akun tidak aktif".equals(msg)) {
            body.put("status", 401);
            body.put("error", "Unauthorized");
            body.put("message", "Akun tidak aktif");
            return ResponseEntity.status(401).body(body);
        }
        if ("Durasi harus bilangan bulat positif".equals(msg)) {
            body.put("status", 400);
            body.put("error", "Bad Request");
            body.put("message", "Durasi harus bilangan bulat positif");
            return ResponseEntity.badRequest().body(body);
        }
        if ("Project tidak ditemukan".equals(msg)) {
            body.put("status", 400);
            body.put("error", "Bad Request");
            body.put("message", "Project tidak ditemukan");
            return ResponseEntity.badRequest().body(body);
        }
        if ("Project tidak tersedia atau tidak aktif".equals(msg)) {
            body.put("status", 400);
            body.put("error", "Bad Request");
            body.put("message", "Project tidak tersedia atau tidak aktif");
            return ResponseEntity.badRequest().body(body);
        }
        if ("Anda hanya dapat mengakses timesheet milik sendiri".equals(msg)) {
            body.put("status", 403);
            body.put("error", "Forbidden");
            body.put("message", "Anda hanya dapat mengakses timesheet milik sendiri");
            return ResponseEntity.status(403).body(body);
        }
        if ("Anda hanya dapat mengubah timesheet milik sendiri".equals(msg)) {
            body.put("status", 403);
            body.put("error", "Forbidden");
            body.put("message", "Anda hanya dapat mengubah timesheet milik sendiri");
            return ResponseEntity.status(403).body(body);
        }
        if ("Anda hanya dapat menghapus timesheet milik sendiri".equals(msg)) {
            body.put("status", 403);
            body.put("error", "Forbidden");
            body.put("message", "Anda hanya dapat menghapus timesheet milik sendiri");
            return ResponseEntity.status(403).body(body);
        }
        if ("User tidak boleh men-filter berdasarkan user lain".equals(msg)) {
            body.put("status", 403);
            body.put("error", "Forbidden");
            body.put("message", "User tidak boleh men-filter berdasarkan user lain");
            return ResponseEntity.status(403).body(body);
        }
        if ("Tanggal awal tidak boleh melewati tanggal akhir".equals(msg)) {
            body.put("status", 400);
            body.put("error", "Bad Request");
            body.put("message", "Tanggal awal tidak boleh melewati tanggal akhir");
            return ResponseEntity.badRequest().body(body);
        }
        if ("Timesheet tidak ditemukan".equals(msg)) {
            body.put("status", 404);
            body.put("error", "Not Found");
            body.put("message", "Timesheet tidak ditemukan");
            return ResponseEntity.status(404).body(body);
        }

        body.put("status", 500);
        body.put("error", "Internal Server Error");
        body.put("message", "Terjadi kesalahan internal");
        return ResponseEntity.status(500).body(body);
    }
}