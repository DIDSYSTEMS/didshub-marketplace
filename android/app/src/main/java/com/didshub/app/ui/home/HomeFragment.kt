package com.didshub.app.ui.home

import android.content.Intent
import android.os.Bundle
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.lifecycle.lifecycleScope
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.LinearLayoutManager
import com.didshub.app.data.api.RetrofitClient
import com.didshub.app.data.model.Product
import com.didshub.app.data.model.WishlistRequest
import com.didshub.app.databinding.FragmentHomeBinding
import com.didshub.app.ui.detail.ProductDetailActivity
import kotlinx.coroutines.launch

class HomeFragment : Fragment() {

    private var _binding: FragmentHomeBinding? = null
    private val binding get() = _binding!!

    private lateinit var brandAdapter: BrandAdapter
    private lateinit var productAdapter: ProductAdapter

    private var selectedBrandSlug: String? = null
    private var searchQuery: String? = null

    private val wishlistMap = mutableMapOf<Int, Int>()

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?,
        savedInstanceState: Bundle?
    ): View {
        _binding = FragmentHomeBinding.inflate(inflater, container, false)
        return binding.root
    }

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        super.onViewCreated(view, savedInstanceState)

        setupRecyclerViews()
        setupListeners()
        loadData(true)
    }

    private fun setupRecyclerViews() {
        brandAdapter = BrandAdapter { brand ->
            selectedBrandSlug = brand?.slug
            loadProducts()
        }
        binding.rvBrands.layoutManager = LinearLayoutManager(requireContext(), LinearLayoutManager.HORIZONTAL, false)
        binding.rvBrands.adapter = brandAdapter

        productAdapter = ProductAdapter(
            onProductClick = { product ->
                val intent = Intent(requireContext(), ProductDetailActivity::class.java).apply {
                    putExtra("PRODUCT_ID", product.id)
                }
                startActivity(intent)
            },
            onWishlistClick = { product, isFav ->
                toggleWishlist(product, isFav)
            }
        )
        binding.rvProducts.layoutManager = GridLayoutManager(requireContext(), 2)
        binding.rvProducts.adapter = productAdapter
    }

    private fun setupListeners() {
        binding.swipeRefresh.setOnRefreshListener {
            loadData(false)
        }

        binding.etSearch.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_SEARCH) {
                performSearch()
                true
            } else {
                false
            }
        }

        binding.etSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                if (s.isNullOrEmpty()) {
                    searchQuery = null
                    loadProducts()
                }
            }
            override fun afterTextChanged(s: Editable?) {}
        })
    }

    private fun performSearch() {
        val query = binding.etSearch.text.toString().trim()
        searchQuery = if (query.isEmpty()) null else query
        loadProducts()
    }

    private fun loadData(showLoader: Boolean) {
        if (showLoader) binding.swipeRefresh.isRefreshing = true

        viewLifecycleOwner.lifecycleScope.launch {
            try {
                val brandsResponse = RetrofitClient.instance.getBrands()
                if (brandsResponse.isSuccessful && brandsResponse.body() != null) {
                    val brandsList = brandsResponse.body()!!.data ?: emptyList()
                    brandAdapter.updateBrands(brandsList)
                }

                loadWishlistData()
                loadProducts()

            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Failed to load home feeds: ${e.localizedMessage}", Toast.LENGTH_LONG).show()
            } finally {
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }

    private suspend fun loadWishlistData() {
        try {
            val wishlistResponse = RetrofitClient.instance.getWishlist()
            if (wishlistResponse.isSuccessful && wishlistResponse.body() != null) {
                val wishlistList = wishlistResponse.body()!!.data ?: emptyList()
                wishlistMap.clear()
                for (item in wishlistList) {
                    wishlistMap[item.productId] = item.id
                }
                productAdapter.updateWishlist(wishlistMap.keys)
            }
        } catch (e: Exception) {
            // Ignore wishlist fetch error quietly
        }
    }

    private fun loadProducts() {
        viewLifecycleOwner.lifecycleScope.launch {
            binding.swipeRefresh.isRefreshing = true
            try {
                val response = RetrofitClient.instance.getProducts(
                    brand = selectedBrandSlug,
                    search = searchQuery
                )
                if (response.isSuccessful && response.body() != null) {
                    val productsList = response.body()!!.data ?: emptyList()
                    productAdapter.updateProducts(productsList)

                    if (productsList.isEmpty()) {
                        binding.layoutEmptyState.visibility = View.VISIBLE
                        binding.rvProducts.visibility = View.GONE
                    } else {
                        binding.layoutEmptyState.visibility = View.GONE
                        binding.rvProducts.visibility = View.VISIBLE
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Network error: ${e.localizedMessage}", Toast.LENGTH_SHORT).show()
            } finally {
                binding.swipeRefresh.isRefreshing = false
            }
        }
    }

    private fun toggleWishlist(product: Product, isFav: Boolean) {
        viewLifecycleOwner.lifecycleScope.launch {
            try {
                if (isFav) {
                    val response = RetrofitClient.instance.addToWishlist(WishlistRequest(product.id))
                    if (response.isSuccessful) {
                        Toast.makeText(requireContext(), "Added to Wishlist", Toast.LENGTH_SHORT).show()
                        loadWishlistData()
                    }
                } else {
                    val itemId = wishlistMap[product.id]
                    if (itemId != null) {
                        val response = RetrofitClient.instance.removeFromWishlist(itemId)
                        if (response.isSuccessful) {
                            Toast.makeText(requireContext(), "Removed from Wishlist", Toast.LENGTH_SHORT).show()
                            loadWishlistData()
                        }
                    }
                }
            } catch (e: Exception) {
                Toast.makeText(requireContext(), "Wishlist update failed", Toast.LENGTH_SHORT).show()
            }
        }
    }

    override fun onDestroyView() {
        super.onDestroyView()
        _binding = null
    }
}
