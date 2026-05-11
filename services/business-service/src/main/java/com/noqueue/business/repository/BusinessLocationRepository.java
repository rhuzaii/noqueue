package com.noqueue.business.repository;

import com.noqueue.business.domain.BusinessLocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface BusinessLocationRepository extends JpaRepository<BusinessLocation, UUID> {
    List<BusinessLocation> findByBusiness_Id(UUID businessId);
}
