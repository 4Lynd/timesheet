package com.example.timesheet.config;

import com.example.timesheet.persistence.Project;
import com.example.timesheet.persistence.ProjectRepository;
import com.example.timesheet.persistence.User;
import com.example.timesheet.persistence.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataSeedRunner {

    @Bean
    public ApplicationRunner dataSeed(UserRepository userRepository,
                                      ProjectRepository projectRepository,
                                      PasswordEncoder passwordEncoder,
                                      @Value("${seed.admin.password}") String adminPassword,
                                      @Value("${seed.user.password}") String userPassword) {
        return args -> {
            // Idempotent seed: only create users if none exist
            if (userRepository.count() == 0) {
                User admin = new User("Administrator", "admin@example.com",
                        passwordEncoder.encode(adminPassword), "ADMIN", true);
                User user1 = new User("Budi Santoso", "user1@example.com",
                        passwordEncoder.encode(userPassword), "USER", true);
                User user2 = new User("Siti Rahayu", "user2@example.com",
                        passwordEncoder.encode(userPassword), "USER", true);
                userRepository.save(admin);
                userRepository.save(user1);
                userRepository.save(user2);
            }

            // Idempotent seed: only create projects if none exist
            if (projectRepository.count() == 0) {
                projectRepository.save(new Project("PROJ-A", "Website Perusahaan", true));
                projectRepository.save(new Project("PROJ-B", "Aplikasi Mobile", true));
                projectRepository.save(new Project("PROJ-C", "Sistem Akuntansi", true));
                projectRepository.save(new Project("PROJ-D", "Migrasi Cloud", true));
                projectRepository.save(new Project("PROJ-E", "Project Tidak Aktif", false));
            }
        };
    }
}