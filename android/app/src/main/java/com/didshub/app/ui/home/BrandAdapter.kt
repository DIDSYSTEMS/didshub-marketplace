package com.didshub.app.ui.home

import android.view.LayoutInflater
import android.view.ViewGroup
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import com.didshub.app.R
import com.didshub.app.data.model.Brand
import com.didshub.app.databinding.ItemBrandBinding

class BrandAdapter(
    private var brands: List<Brand> = emptyList(),
    private val onBrandClick: (Brand?) -> Unit
) : RecyclerView.Adapter<BrandAdapter.BrandViewHolder>() {

    private var selectedPosition = 0

    init {
        // Initialize with just "All" first
        brands = listOf(Brand(0, "All", "all", null))
    }

    fun updateBrands(newBrands: List<Brand>) {
        val allBrand = Brand(0, "All", "all", null)
        brands = listOf(allBrand) + newBrands
        selectedPosition = 0
        notifyDataSetChanged()
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): BrandViewHolder {
        val binding = ItemBrandBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return BrandViewHolder(binding)
    }

    override fun onBindViewHolder(holder: BrandViewHolder, position: Int) {
        val brand = brands[position]
        holder.bind(brand, position == selectedPosition)
    }

    override fun getItemCount(): Int = brands.size

    inner class BrandViewHolder(private val binding: ItemBrandBinding) : RecyclerView.ViewHolder(binding.root) {
        fun bind(brand: Brand, isSelected: Boolean) {
            binding.tvBrandName.text = brand.name

            val context = binding.root.context
            if (isSelected) {
                binding.cardBrand.setCardBackgroundColor(ContextCompat.getColor(context, R.color.colorSecondary))
                binding.tvBrandName.setTextColor(ContextCompat.getColor(context, R.color.white))
                binding.cardBrand.strokeColor = ContextCompat.getColor(context, R.color.colorSecondary)
            } else {
                binding.cardBrand.setCardBackgroundColor(ContextCompat.getColor(context, R.color.cardBackground))
                binding.tvBrandName.setTextColor(ContextCompat.getColor(context, R.color.textPrimary))
                binding.cardBrand.strokeColor = ContextCompat.getColor(context, R.color.dividerColor)
            }

            binding.root.setOnClickListener {
                val currentPosition = adapterPosition
                if (currentPosition != RecyclerView.NO_POSITION && selectedPosition != currentPosition) {
                    val prevSelected = selectedPosition
                    selectedPosition = currentPosition
                    notifyItemChanged(prevSelected)
                    notifyItemChanged(selectedPosition)
                    if (brand.slug == "all") {
                        onBrandClick(null)
                    } else {
                        onBrandClick(brand)
                    }
                }
            }
        }
    }
}
