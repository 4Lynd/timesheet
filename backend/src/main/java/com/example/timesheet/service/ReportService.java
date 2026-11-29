package com.example.timesheet.service;

import com.example.timesheet.config.TimesheetReportSource;
import com.example.timesheet.persistence.User;
import com.example.timesheet.persistence.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final TimesheetReportSource reportSource;
    private final UserRepository userRepository;

    @Autowired
    public ReportService(TimesheetReportSource reportSource, UserRepository userRepository) {
        this.reportSource = reportSource;
        this.userRepository = userRepository;
    }

    public ReportData getReport(Long currentUserId, String currentUserRole,
                                Long userIdFilter, LocalDate dateFrom, LocalDate dateTo,
                                Long projectId) {
        boolean isAdmin = "ADMIN".equals(currentUserRole);

        if (dateFrom != null && dateTo != null && dateFrom.isAfter(dateTo)) {
            throw new IllegalArgumentException("Tanggal awal tidak boleh melewati tanggal akhir");
        }

        List<Object[]> rowsObj;
        int[] grandTotals;

        if (!isAdmin) {
            if (userIdFilter != null) {
                throw new AccessDeniedException("User tidak boleh men-filter laporan berdasarkan user lain");
            }
            rowsObj = reportSource.getReportRows(dateFrom, dateTo, projectId, currentUserId);
            grandTotals = reportSource.getGrandTotals(dateFrom, dateTo, projectId, currentUserId);
        } else {
            if (userIdFilter != null && projectId != null) {
                rowsObj = reportSource.getReportRows(dateFrom, dateTo, projectId, userIdFilter);
                grandTotals = reportSource.getGrandTotals(dateFrom, dateTo, projectId, userIdFilter);
            } else if (userIdFilter != null) {
                rowsObj = reportSource.getReportRows(dateFrom, dateTo, projectId, userIdFilter);
                grandTotals = reportSource.getGrandTotals(dateFrom, dateTo, projectId, userIdFilter);
            } else if (projectId != null) {
                rowsObj = reportSource.getReportRows(dateFrom, dateTo, projectId, null);
                grandTotals = reportSource.getGrandTotals(dateFrom, dateTo, projectId, null);
            } else {
                rowsObj = reportSource.getReportRows(dateFrom, dateTo, null, null);
                grandTotals = reportSource.getGrandTotals(dateFrom, dateTo, null, null);
            }
        }

        // Transform Object[] rows to ReportRow objects
        List<ReportRow> rows = new ArrayList<>();
        for (Object[] rowObj : rowsObj) {
            ReportRow row = new ReportRow(
                    ((Number) rowObj[0]).longValue(),
                    (String) rowObj[1],
                    ((Number) rowObj[2]).longValue(),
                    (String) rowObj[3],
                    (String) rowObj[4],
                    ((Number) rowObj[5]).intValue(),
                    ((Number) rowObj[6]).intValue()
            );
            rows.add(row);
        }

        int grandTotalMinutes = grandTotals[0];
        int grandEntryCount = grandTotals[1];

        return new ReportData(rows, grandTotalMinutes, grandEntryCount);
    }

    public static class ReportRow {
        public final Long userId;
        public final String userName;
        public final Long projectId;
        public final String projectCode;
        public final String projectName;
        public final int entryCount;
        public final int totalMinutes;

        public ReportRow(Long userId, String userName, Long projectId,
                         String projectCode, String projectName, int entryCount, int totalMinutes) {
            this.userId = userId;
            this.userName = userName;
            this.projectId = projectId;
            this.projectCode = projectCode;
            this.projectName = projectName;
            this.entryCount = entryCount;
            this.totalMinutes = totalMinutes;
        }
    }

    public static class ReportData {
        public final List<ReportRow> rows;
        public final int grandTotalMinutes;
        public final int grandEntryCount;

        public ReportData(List<ReportRow> rows, int grandTotalMinutes, int grandEntryCount) {
            this.rows = rows;
            this.grandTotalMinutes = grandTotalMinutes;
            this.grandEntryCount = grandEntryCount;
        }
    }
}