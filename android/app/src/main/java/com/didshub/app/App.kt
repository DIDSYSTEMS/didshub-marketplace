package com.didshub.app

import android.app.Application
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.local.SessionManager

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val sessionManager = SessionManager(applicationContext)
        RetrofitClient.init(sessionManager)
    }
}
