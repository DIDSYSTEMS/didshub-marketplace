package com.didshub.app.data.repository

import com.didshub.app.data.api.ApiService
import com.didshub.app.data.model.*
import retrofit2.Response

class UserRepository(private val apiService: ApiService) {

    suspend fun login(request: LoginRequest): Response<AuthResponse> {
        return apiService.login(request)
    }

    suspend fun register(request: RegisterRequest): Response<AuthResponse> {
        return apiService.register(request)
    }

    suspend fun getProfile(): Response<ProfileResponse> {
        return apiService.getProfile()
    }

    suspend fun updateProfile(request: UpdateProfileRequest): Response<ApiResponse> {
        return apiService.updateProfile(request)
    }

    suspend fun getAddresses(): Response<AddressListResponse> {
        return apiService.getAddresses()
    }

    suspend fun addAddress(request: AddressRequest): Response<ApiResponse> {
        return apiService.addAddress(request)
    }

    suspend fun getNotifications(): Response<NotificationListResponse> {
        return apiService.getNotifications()
    }
}
