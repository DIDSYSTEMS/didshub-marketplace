package com.didshub.app.ui.checkout

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.didshub.app.R
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.model.Address
import com.didshub.app.data.model.CartItem
import com.didshub.app.data.model.OrderRequest
import com.didshub.app.databinding.ActivityCheckoutBinding
import com.didshub.app.ui.orders.OrderTrackingActivity
import kotlinx.coroutines.launch
import java.util.Locale

class CheckoutActivity : AppCompatActivity() {

    private lateinit var binding: ActivityCheckoutBinding
    private var subtotal = 0.0
    private var discount = 0.0
    private val deliveryFee = 2500.0

    private var defaultAddress: Address? = null
    private var couponAppliedCode: String? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityCheckoutBinding.inflate(layoutInflater)
        setContentView(binding.root)

        setupViews()
        loadCheckoutData()
    }

    private fun setupViews() {
        binding.btnCheckoutBack.setOnClickListener { finish() }

        binding.btnApplyCoupon.setOnClickListener {
            applyCouponCode()
        }

        binding.btnPlaceOrder.setOnClickListener {
            performPlaceOrder()
        }
    }

    private fun loadCheckoutData() {
        lifecycleScope.launch {
            try {
                val cartResponse = RetrofitClient.instance.getCart()
                if (cartResponse.isSuccessful && cartResponse.body() != null) {
                    val cartItems = cartResponse.body()!!.data ?: emptyList()
                    calculateTotals(cartItems)
                }

                val addressResponse = RetrofitClient.instance.getAddresses()
                if (addressResponse.isSuccessful && addressResponse.body() != null) {
                    val addressList = addressResponse.body()!!.data ?: emptyList()
                    defaultAddress = addressList.find { it.isDefault } ?: addressList.firstOrNull()

                    if (defaultAddress != null) {
                        binding.tvCheckoutAddressTitle.text = defaultAddress!!.title
                        binding.tvCheckoutAddressBody.text = "${defaultAddress!!.street}, ${defaultAddress!!.city}, ${defaultAddress!!.state}, ${defaultAddress!!.country}"
                    } else {
                        binding.tvCheckoutAddressTitle.text = "No Shipping Address"
                        binding.tvCheckoutAddressBody.text = "Please add an address in your Profile tab first."
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(this@CheckoutActivity, "Load error: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun calculateTotals(items: List<CartItem>) {
        subtotal = 0.0
        for (item in items) {
            subtotal += item.lineTotal
        }
        updatePriceSummary()
    }

    private fun updatePriceSummary() {
        val total = subtotal - discount + deliveryFee
        val currencySymbol = "₦"

        binding.tvCheckoutSubtotal.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", subtotal)}"
        binding.tvCheckoutDiscount.text = "-$currencySymbol${String.format(Locale.getDefault(), "%,.0f", discount)}"
        binding.tvCheckoutDelivery.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", deliveryFee)}"
        binding.tvCheckoutTotal.text = "$currencySymbol${String.format(Locale.getDefault(), "%,.0f", total)}"
    }

    private fun applyCouponCode() {
        val code = binding.etCouponCode.text.toString().trim()
        if (code.isEmpty()) return

        if (code.uppercase(Locale.ROOT) == "WELCOME10") {
            discount = subtotal * 0.1
            couponAppliedCode = code
            updatePriceSummary()
            Toast.makeText(this, "Promo Code WELCOME10 applied! 10% Discount.", Toast.LENGTH_SHORT).show()
            binding.etCouponCode.isEnabled = false
            binding.btnApplyCoupon.isEnabled = false
        } else {
            Toast.makeText(this, "Invalid coupon code", Toast.LENGTH_SHORT).show()
        }
    }

    private fun performPlaceOrder() {
        if (defaultAddress == null) {
            Toast.makeText(this, "Please add shipping address in your Profile tab first", Toast.LENGTH_LONG).show()
            return
        }

        val paymentMethod = when (binding.rgPayment.checkedRadioButtonId) {
            R.id.rb_paystack -> "paystack"
            R.id.rb_flutterwave -> "flutterwave"
            else -> "cod"
        }

        binding.btnPlaceOrder.isEnabled = false
        lifecycleScope.launch {
            try {
                val response = RetrofitClient.instance.placeOrder(
                    OrderRequest(
                        addressId = defaultAddress!!.id,
                        couponCode = couponAppliedCode,
                        paymentMethod = paymentMethod
                    )
                )

                if (response.isSuccessful && response.body() != null && response.body()!!.success) {
                    val placeData = response.body()!!.data
                    Toast.makeText(this@CheckoutActivity, "Order placed successfully!", Toast.LENGTH_LONG).show()

                    if (placeData != null) {
                        val intent = Intent(this@CheckoutActivity, OrderTrackingActivity::class.java).apply {
                            putExtra("ORDER_ID", placeData.orderId)
                        }
                        startActivity(intent)
                    }
                    finish()
                } else {
                    Toast.makeText(this@CheckoutActivity, response.body()?.message ?: "Order placement failed", Toast.LENGTH_LONG).show()
                    binding.btnPlaceOrder.isEnabled = true
                }
            } catch (e: Exception) {
                Toast.makeText(this@CheckoutActivity, "Error: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
                binding.btnPlaceOrder.isEnabled = true
            }
        }
    }
}
