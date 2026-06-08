package com.didshub.app.ui.ai

import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import androidx.recyclerview.widget.RecyclerView
import com.didshub.app.data.model.ChatMessage
import com.didshub.app.databinding.ItemChatMessageBinding

class ChatAdapter(
    private val messages: MutableList<ChatMessage> = mutableListOf()
) : RecyclerView.Adapter<ChatAdapter.ChatViewHolder>() {

    fun addMessage(message: ChatMessage) {
        messages.add(message)
        notifyItemInserted(messages.size - 1)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): ChatViewHolder {
        val binding = ItemChatMessageBinding.inflate(LayoutInflater.from(parent.context), parent, false)
        return ChatViewHolder(binding)
    }

    override fun onBindViewHolder(holder: ChatViewHolder, position: Int) {
        holder.bind(messages[position])
    }

    override fun getItemCount(): Int = messages.size

    class ChatViewHolder(private val binding: ItemChatMessageBinding) : RecyclerView.ViewHolder(binding.root) {
        fun bind(message: ChatMessage) {
            if (message.isUser) {
                binding.layoutUserBubble.visibility = View.VISIBLE
                binding.layoutAiBubble.visibility = View.GONE
                binding.tvUserText.text = message.text
            } else {
                binding.layoutAiBubble.visibility = View.VISIBLE
                binding.layoutUserBubble.visibility = View.GONE
                binding.tvAiText.text = message.text
            }
        }
    }
}
