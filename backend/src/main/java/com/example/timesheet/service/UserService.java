package com.example.timesheet.service;

import com.example.timesheet.persistence.User;
import com.example.timesheet.persistence.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Autowired
    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<User> findAll() {
        return userRepository.findAll();
    }

    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User tidak ditemukan"));
    }

    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User tidak ditemukan"));
    }

    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    @Transactional
    public User create(String name, String email, String role, String password) {
        if (existsByEmail(email)) {
            throw new RuntimeException("Email sudah terdaftar");
        }
        if (!"ADMIN".equals(role) && !"USER".equals(role)) {
            throw new IllegalArgumentException("Role harus ADMIN atau USER");
        }
        User user = new User(name, email, passwordEncoder.encode(password), role, true);
        return userRepository.save(user);
    }

    @Transactional
    public User update(Long id, String name, String role, Boolean active) {
        User user = findById(id);
        if (name != null) user.setName(name);
        if (role != null) {
            if (!"ADMIN".equals(role) && !"USER".equals(role)) {
                throw new IllegalArgumentException("Role harus ADMIN atau USER");
            }
            user.setRole(role);
        }
        if (active != null) user.setActive(active);
        return userRepository.save(user);
    }
}