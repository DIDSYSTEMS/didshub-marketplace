package com.didshub.app.ui.splash

import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.didshub.app.MainActivity
import com.didshub.app.R
import com.didshub.app.data.local.SessionManager
import com.didshub.app.ui.auth.OnboardingActivity
import kotlinx.coroutines.flow.first

class SplashActivity : AppCompatActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_splash)

        Handler(Looper.getMainLooper()).postDelayed({
            checkSessionAndNavigate()
        }, 1500)
    }

    private fun checkSessionAndNavigate() {
        val sessionManager = SessionManager(applicationContext)
        lifecycleScope.launchWhenCreated {
            val token = sessionManager.token.first()
            if (token.isNullOrEmpty()) {
                startActivity(Intent(this@SplashActivity, OnboardingActivity::class.java))
            } else {
                startActivity(Intent(this@SplashActivity, MainActivity::class.java))
            }
            finish()
        }
    }
}
