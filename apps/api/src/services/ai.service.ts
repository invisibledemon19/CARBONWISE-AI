import { prisma } from '../db/db.js';
import { Category, InsightCard } from '@cw/types';
import { logger } from '../utils/logger.js';
import { cache } from '../cache/cache.js';

export class AIService {
  private static claudeKey = process.env.CLAUDE_API_KEY || '';
  private static geminiKey = process.env.GEMINI_API_KEY || '';

  /**
   * Generates the weekly insights for a user.
   * Caches results in Redis/Memory for 7 days.
   */
  static async generateWeeklyInsights(userId: string, forceRefresh = false) {
    const cacheKey = `user:${userId}:insights:latest`;
    
    if (!forceRefresh) {
      const cached = await cache.get(cacheKey);
      if (cached) {
        logger.info(`Returning cached insights for user: ${userId}`);
        return JSON.parse(cached);
      }
    }

    // 1. Gather user's last 7 days of logs
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    
    const logs = await prisma.emissionLog.findMany({
      where: {
        userId,
        loggedAt: { gte: oneWeekAgo },
      },
    });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error('User not found');

    // Calculate totals by category
    const byCategory: Record<Category, number> = {
      TRANSPORT: 0,
      ENERGY: 0,
      DIET: 0,
      SHOPPING: 0,
    };
    let totalCO2 = 0;
    for (const log of logs) {
      const cat = log.category as Category;
      byCategory[cat] += log.co2Kg;
      totalCO2 += log.co2Kg;
    }

    // Sort categories by highest footprint
    const sortedCategories = (Object.keys(byCategory) as Category[]).sort(
      (a, b) => byCategory[b] - byCategory[a]
    );

    const primaryCategory = sortedCategories[0] || 'TRANSPORT';

    let weeklyChallengeTitle = 'Green Commute Challenge';
    let weeklyChallengeDesc = 'Try taking public transit or carpooling for all your commutes this week to reduce fuel consumption.';
    let weeklyChallengeCO2Savings = 15.0;
    let cards: InsightCard[] = [];

    // Check if we have active API keys for Claude or Gemini
    if (this.claudeKey) {
      try {
        const result = await this.callClaudeAPI(user, byCategory, totalCO2, logs);
        if (result) {
          await cache.set(cacheKey, JSON.stringify(result), 7 * 24 * 3600);
          return result;
        }
      } catch (e: any) {
        logger.error(`Claude API error: ${e.message}. Using rule-based fallback.`);
      }
    } else if (this.geminiKey) {
      try {
        const result = await this.callGeminiAPI(user, byCategory, totalCO2, logs);
        if (result) {
          await cache.set(cacheKey, JSON.stringify(result), 7 * 24 * 3600);
          return result;
        }
      } catch (e: any) {
        logger.error(`Gemini API error: ${e.message}. Using rule-based fallback.`);
      }
    }

    // Rule-based Fallback Generator (Intelligent Mock)
    logger.info(`Generating fallback insights for user ${userId} based on primary category ${primaryCategory}`);
    
    if (primaryCategory === 'TRANSPORT') {
      weeklyChallengeTitle = 'Public Transit Commuter';
      weeklyChallengeDesc = 'Replace three car trips with metro, train, or bus travel this week.';
      weeklyChallengeCO2Savings = 18.5;
      cards = [
        {
          id: 'card_1',
          title: 'Train vs. Car Commuting',
          description: `Your transportation logs represent your highest emissions at ${byCategory.TRANSPORT.toFixed(1)} kg. Switching to train transit emits 75% less CO2 per kilometer.`,
          co2SavingsKg: 12.0,
          category: 'TRANSPORT',
          actionKey: 'switch_to_train',
        },
        {
          id: 'card_2',
          title: 'Combine Small Errands',
          description: 'Cold starts in combustion vehicles consume up to 40% more fuel in the first 4 kilometers. Grouping your weekend grocery runs saves trip overhead.',
          co2SavingsKg: 4.5,
          category: 'TRANSPORT',
          actionKey: 'group_trips',
        },
        {
          id: 'card_3',
          title: 'Unpack the Trunk',
          description: 'Carrying an extra 50 kg of unnecessary items in your trunk reduces fuel efficiency by 2%. Declutter your vehicle to reduce drag and weight.',
          co2SavingsKg: 2.0,
          category: 'TRANSPORT',
          actionKey: 'declutter_car',
        },
      ];
    } else if (primaryCategory === 'ENERGY') {
      weeklyChallengeTitle = 'Power Down Week';
      weeklyChallengeDesc = 'Unplug standby electronics and lower your thermostat by 1°C (or raise by 1°C if cooling).';
      weeklyChallengeCO2Savings = 12.0;
      cards = [
        {
          id: 'card_1',
          title: 'Slay Standby Vampires',
          description: 'Devices in standby mode account for up to 10% of household electricity bills. Use smart power strips to shut down idle TVs and computers.',
          co2SavingsKg: 6.0,
          category: 'ENERGY',
          actionKey: 'smart_power_strips',
        },
        {
          id: 'card_2',
          title: 'Thermostat Adjustment',
          description: 'Adjusting your home heating or cooling by just 1°C saves approximately 8% of energy consumption. Try wearing a sweater indoors or using a fan.',
          co2SavingsKg: 9.0,
          category: 'ENERGY',
          actionKey: 'thermostat_shift',
        },
        {
          id: 'card_3',
          title: 'LED Lighting Upgrade',
          description: 'LED bulbs use 75% less energy than incandescent lighting and last 25 times longer. Replace your main living room fixtures first.',
          co2SavingsKg: 3.5,
          category: 'ENERGY',
          actionKey: 'led_retrofit',
        },
      ];
    } else if (primaryCategory === 'DIET') {
      weeklyChallengeTitle = 'Meatless Monday & More';
      weeklyChallengeDesc = 'Commit to a fully plant-based diet for 3 consecutive days this week.';
      weeklyChallengeCO2Savings = 20.0;
      cards = [
        {
          id: 'card_1',
          title: 'Swap Beef for Beans',
          description: 'Beef lifecycle emissions are 60x higher than peas or beans per gram of protein. Swapping beef meals for plant-based proteins significantly trims your diet footprint.',
          co2SavingsKg: 14.5,
          category: 'DIET',
          actionKey: 'plant_protein_swap',
        },
        {
          id: 'card_2',
          title: 'Reduce Food Waste',
          description: 'A family of four wastes up to 25% of purchased food. Creating a weekly meal prep schedule and freezing leftovers cuts grocery decay emissions.',
          co2SavingsKg: 8.0,
          category: 'DIET',
          actionKey: 'meal_prep_audit',
        },
        {
          id: 'card_3',
          title: 'Choose Seasonal Produce',
          description: 'Out-of-season fruits flown in from other hemispheres carry high transport overhead. Check local farmer guides for winter or summer seasonal crops.',
          co2SavingsKg: 3.0,
          category: 'DIET',
          actionKey: 'seasonal_eating',
        },
      ];
    } else {
      // SHOPPING or fallback
      weeklyChallengeTitle = 'Minimalist Purchasing';
      weeklyChallengeDesc = 'Try a "no-buy" week on non-essential goods (clothing, home decor, electronics).';
      weeklyChallengeCO2Savings = 22.0;
      cards = [
        {
          id: 'card_1',
          title: 'Buy Secondhand First',
          description: 'A new pair of jeans requires 7,500 liters of water and emits 33 kg of CO2 during manufacturing. Try thrift shops or online consignment stores.',
          co2SavingsKg: 16.0,
          category: 'SHOPPING',
          actionKey: 'thrift_shopping',
        },
        {
          id: 'card_2',
          title: 'Repair over Replace',
          description: 'Electronic components represent high carbon manufacturing overheads. Repairing or upgrading storage on your current device instead of buying new avoids mining footprints.',
          co2SavingsKg: 25.0,
          category: 'SHOPPING',
          actionKey: 'repair_electronics',
        },
        {
          id: 'card_3',
          title: 'Ditch Fast Fashion',
          description: 'Polyester clothing production emits double the greenhouse gas footprint of cotton. Invest in high-quality, durable fibers that last.',
          co2SavingsKg: 8.5,
          category: 'SHOPPING',
          actionKey: 'slow_fashion',
        },
      ];
    }

    // Save fallback to DB and return
    const dbResult = await prisma.insight.create({
      data: {
        userId,
        weeklyChallengeTitle,
        weeklyChallengeDesc,
        weeklyChallengeCO2Savings,
        cards: JSON.stringify(cards),
      },
    });

    const parsedResult = {
      id: dbResult.id,
      userId: dbResult.userId,
      weeklyChallengeTitle: dbResult.weeklyChallengeTitle,
      weeklyChallengeDesc: dbResult.weeklyChallengeDesc,
      weeklyChallengeCO2Savings: dbResult.weeklyChallengeCO2Savings,
      cards,
      createdAt: dbResult.createdAt,
    };

    await cache.set(cacheKey, JSON.stringify(parsedResult), 7 * 24 * 3600);
    return parsedResult;
  }

  /**
   * SSE Chat implementation: streams response text in chunk intervals
   */
  static async streamChatResponse(
    userMessage: string,
    history: any[],
    userContext: { totalCO2: number; primaryEmissions: string },
    writeChunk: (chunk: string) => void,
    done: () => void
  ) {
    if (this.claudeKey) {
      try {
        await this.streamClaudeChat(userMessage, history, userContext, writeChunk, done);
        return;
      } catch (e) {
        logger.error(`Claude stream chat failed: ${e}. Using mock streaming.`);
      }
    }

    // Mock Streaming Response Generator
    const replies = [
      `Hello! I noticed you have been tracking your carbon footprint. Based on your current logs, your carbon emissions total **${userContext.totalCO2.toFixed(1)} kg CO2e**, with your main footprint driving from **${userContext.primaryEmissions}**.\n\n`,
      `Here are three highly actionable tips to start reducing this footprint immediately:\n`,
      `1. **Optimize transport**: Swap short driving trips under 3km with walking or cycling. This cuts emissions to zero and improves cardiovascular health!\n`,
      `2. **Reduce household draft**: If your primary emissions are energy-based, sealing windows and draft doors blocks heat transfer, saving up to 15% on heating utility emissions.\n`,
      `3. **Transition meal choices**: Integrating just two plant-based days a week can drop your food-related footprint by up to 25%!\n\n`,
      `What specific areas of your daily routine (e.g. your commute, home electricity, grocery choices) would you like to deep-dive into today? I can help calculate the exact savings of your proposed changes!`
    ];

    let fullReply = replies.join('');
    
    // Split reply by words to simulate streaming speed
    const words = fullReply.split(' ');
    let index = 0;

    const interval = setInterval(() => {
      if (index < words.length) {
        writeChunk(words[index] + ' ');
        index++;
      } else {
        clearInterval(interval);
        done();
      }
    }, 45); // ~200 WPM typing speed
  }

  private static async callClaudeAPI(user: any, byCategory: any, totalCO2: number, logs: any[]) {
    // Standard HTTPS post request to Anthropic API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.claudeKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1500,
        temperature: 0.4,
        system: `You are CarbonWise AI, an elite environmental scientist and lifestyle sustainability coach. 
                 Analyze the user's carbon logging data. Generate a weekly challenge and 3 customized actionable insights.
                 Ensure the output is strictly valid JSON format matching this schema:
                 {
                   "weeklyChallengeTitle": "string",
                   "weeklyChallengeDesc": "string",
                   "weeklyChallengeCO2Savings": number,
                   "cards": [
                     {
                       "id": "card_1",
                       "title": "string",
                       "description": "string",
                       "co2SavingsKg": number,
                       "category": "TRANSPORT" | "ENERGY" | "DIET" | "SHOPPING",
                       "actionKey": "string"
                     }
                   ]
                 }
                 Ground all suggestions in the provided footprint data. Do not use generic placeholders. No extra explanations, just return JSON.`,
        messages: [
          {
            role: 'user',
            content: `User Profile: Region: ${user.region}, Locale: ${user.locale}.
                      Footprint Data (Last 7 days):
                      Total emissions: ${totalCO2} kg CO2e.
                      Breakdown:
                      - Transport: ${byCategory.TRANSPORT} kg
                      - Energy: ${byCategory.ENERGY} kg
                      - Diet: ${byCategory.DIET} kg
                      - Shopping: ${byCategory.SHOPPING} kg
                      Raw Logs Summary: ${JSON.stringify(logs.map(l => ({ cat: l.category, key: l.activityKey, qty: l.quantity, co2: l.co2Kg })))}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API returned status ${response.status}`);
    }

    const data: any = await response.json();
    const textContent = data.content?.[0]?.text || '';
    const result = JSON.parse(textContent.trim());

    // Save generated insights to DB
    const dbResult = await prisma.insight.create({
      data: {
        userId: user.id,
        weeklyChallengeTitle: result.weeklyChallengeTitle,
        weeklyChallengeDesc: result.weeklyChallengeDesc,
        weeklyChallengeCO2Savings: result.weeklyChallengeCO2Savings,
        cards: JSON.stringify(result.cards),
      },
    });

    return {
      id: dbResult.id,
      userId: dbResult.userId,
      weeklyChallengeTitle: dbResult.weeklyChallengeTitle,
      weeklyChallengeDesc: dbResult.weeklyChallengeDesc,
      weeklyChallengeCO2Savings: dbResult.weeklyChallengeCO2Savings,
      cards: result.cards,
      createdAt: dbResult.createdAt,
    };
  }

  private static async callGeminiAPI(user: any, byCategory: any, totalCO2: number, logs: any[]) {
    // Support Google Gemini fallback if configured
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.geminiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `You are CarbonWise AI, an elite environmental scientist and lifestyle sustainability coach. 
                       Analyze the user's carbon logging data. Generate a weekly challenge and 3 customized actionable insights.
                       Return strict JSON only matching this schema:
                       {
                         "weeklyChallengeTitle": "string",
                         "weeklyChallengeDesc": "string",
                         "weeklyChallengeCO2Savings": number,
                         "cards": [
                           {
                             "id": "card_1",
                             "title": "string",
                             "description": "string",
                             "co2SavingsKg": number,
                             "category": "TRANSPORT" | "ENERGY" | "DIET" | "SHOPPING",
                             "actionKey": "string"
                           }
                         ]
                       }
                       User Profile: Region: ${user.region}, Locale: ${user.locale}.
                       Footprint Data: Total emissions: ${totalCO2} kg CO2e.
                       Breakdown: Transport: ${byCategory.TRANSPORT} kg, Energy: ${byCategory.ENERGY} kg, Diet: ${byCategory.DIET} kg, Shopping: ${byCategory.SHOPPING} kg.`,
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data: any = await response.json();
    const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const result = JSON.parse(textContent.trim());

    const dbResult = await prisma.insight.create({
      data: {
        userId: user.id,
        weeklyChallengeTitle: result.weeklyChallengeTitle,
        weeklyChallengeDesc: result.weeklyChallengeDesc,
        weeklyChallengeCO2Savings: result.weeklyChallengeCO2Savings,
        cards: JSON.stringify(result.cards),
      },
    });

    return {
      id: dbResult.id,
      userId: dbResult.userId,
      weeklyChallengeTitle: dbResult.weeklyChallengeTitle,
      weeklyChallengeDesc: dbResult.weeklyChallengeDesc,
      weeklyChallengeCO2Savings: dbResult.weeklyChallengeCO2Savings,
      cards: result.cards,
      createdAt: dbResult.createdAt,
    };
  }

  private static async streamClaudeChat(
    userMessage: string,
    history: any[],
    userContext: { totalCO2: number; primaryEmissions: string },
    writeChunk: (chunk: string) => void,
    done: () => void
  ) {
    // Formulate system and message prompts, stream using fetch SSE.
    const messages = history.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'assistant',
      content: msg.content,
    }));
    messages.push({ role: 'user', content: userMessage });

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.claudeKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1000,
        temperature: 0.7,
        stream: true,
        system: `You are CarbonWise AI, an elite carbon footprint coach. 
                 Help the user understand how to reduce their footprint.
                 User Context: Total current emissions tracked: ${userContext.totalCO2.toFixed(1)} kg CO2e.
                 Primary emission category: ${userContext.primaryEmissions}.
                 Be friendly, encouraging, and highly specific. Refer to exact savings in kg CO2e.`,
        messages,
      }),
    });

    if (!response.ok || !response.body) {
      throw new Error('Claude API streaming error');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done: readerDone } = await reader.read();
      if (readerDone) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data:')) {
          const content = line.substring(5).trim();
          if (content === '[DONE]') continue;
          try {
            const parsed = JSON.parse(content);
            if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
              writeChunk(parsed.delta.text);
            }
          } catch (err) {
            // Ignore parse errors on half-read streams
          }
        }
      }
    }
    done();
  }
}
