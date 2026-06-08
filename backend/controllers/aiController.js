import { GoogleGenerativeAI } from '@google/generative-ai';
import db from '../database/connection.js';

export const askAI = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ success: false, message: 'Prompt is required.' });

    // Fetch current products as context
    const [products] = await db.query(`
      SELECT p.name, p.description, p.price, p.discount_price, p.available_sizes, p.available_colors, p.rating,
             b.name AS brand, c.name AS category
      FROM products p JOIN brands b ON p.brand_id = b.id JOIN categories c ON p.category_id = c.id
      WHERE p.status = "active" ORDER BY p.rating DESC LIMIT 20
    `);

    const productContext = products.map(p =>
      `- ${p.brand} ${p.name} | Category: ${p.category} | Price: ₦${p.price.toLocaleString()} | Rating: ${p.rating}/5 | Colors: ${p.available_colors} | Sizes: ${p.available_sizes}`
    ).join('\n');

    const systemPrompt = `You are DIDSHub AI Shopping Assistant, an expert sneaker advisor for a premium Nigerian sneaker marketplace.
Your mission is to help customers find the perfect sneakers for their needs.
Be friendly, concise, professional, and knowledgeable about sports footwear.
Always recommend specific products from the DIDSHub catalog when relevant.
Prices are in Nigerian Naira (₦).

Current Product Catalog:
${productContext}

Guidelines:
- Give specific, personalized recommendations
- Mention exact product names and prices from the catalog
- Consider sport type, budget, brand preference, and comfort needs
- Compare products when asked
- Always be encouraging and helpful
- Keep responses concise (2-4 short paragraphs max)
`;

    let responseText;
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && apiKey.length > 10) {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent([systemPrompt, prompt]);
      responseText = result.response.text();
    } else {
      // Simulation mode for demo purposes
      responseText = generateSimulatedResponse(prompt, products);
    }

    // Log the interaction
    const userId = req.user ? req.user.id : null;
    await db.query('INSERT INTO ai_recommendation_logs (user_id, prompt, response) VALUES (?, ?, ?)', [userId, prompt, responseText]);

    res.json({ success: true, data: { response: responseText } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'AI service error.', error: err.message });
  }
};

function generateSimulatedResponse(prompt, products) {
  const lowerPrompt = prompt.toLowerCase();
  const topProducts = products.slice(0, 3);

  if (lowerPrompt.includes('running')) {
    const running = products.filter(p => p.category.toLowerCase().includes('running'));
    const recs = running.slice(0, 2).map(p => `**${p.brand} ${p.name}** (₦${Number(p.price).toLocaleString()})`).join(' and ');
    return `🏃 For running, I highly recommend ${recs || 'our premium running collection'}. These feature superior cushioning and responsive soles designed for daily runs. Check out our Running Shoes category for the full selection!`;
  }
  if (lowerPrompt.includes('basketball')) {
    const bball = products.filter(p => p.category.toLowerCase().includes('basketball'));
    const recs = bball.slice(0, 1).map(p => `**${p.brand} ${p.name}** (₦${Number(p.price).toLocaleString()})`).join('');
    return `🏀 For basketball, ${recs || 'our basketball collection'} is the top pick! Built for court dominance with superior ankle support, traction, and explosive cushioning. Perfect for both indoor and outdoor play.`;
  }
  if (lowerPrompt.includes('budget') || lowerPrompt.includes('affordable') || lowerPrompt.includes('cheap')) {
    const affordable = [...products].sort((a, b) => a.price - b.price).slice(0, 2);
    const recs = affordable.map(p => `**${p.brand} ${p.name}** (₦${Number(p.price).toLocaleString()})`).join(' and ');
    return `💰 Looking for great value? Our most budget-friendly picks are ${recs}. Both offer premium comfort and style without breaking the bank. Apply coupon code **DIDSHUB10** for an extra 10% off!`;
  }
  if (lowerPrompt.includes('compare')) {
    return `⚖️ Great question! To compare sneakers, I look at cushioning technology, weight, durability, and value. Our top-rated options each excel in different areas — Nike for responsive cushioning, Adidas for energy return with BOOST, New Balance for superior arch support, and Asics for stability running. Which two would you like me to compare specifically?`;
  }

  const rec = topProducts[0];
  return `👟 Welcome to DIDSHub AI! I'm here to help you find your perfect sneakers. Our current top pick is the **${rec?.brand} ${rec?.name}** at ₦${Number(rec?.price).toLocaleString()} with a ${rec?.rating}/5 rating. You can ask me about running shoes, basketball shoes, budget options, brand comparisons, or sizing recommendations. What are you looking for today?`;
}
