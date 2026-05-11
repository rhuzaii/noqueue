package com.noqueue.business.service;

import com.noqueue.business.dto.AddLocationRequest;
import com.noqueue.business.dto.BusinessResponse;
import com.noqueue.business.dto.RegisterBusinessRequest;

import java.util.List;
import java.util.UUID;

public interface BusinessService {
    BusinessResponse registerBusiness(UUID ownerId, RegisterBusinessRequest request);
    BusinessResponse getBusiness(UUID businessId);
    List<BusinessResponse> getMyBusinesses(UUID ownerId);
    BusinessResponse addLocation(UUID ownerId, AddLocationRequest request);
}
