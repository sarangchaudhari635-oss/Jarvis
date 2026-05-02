import openai
import config

class AIClient:
    def __init__(self):
        self.client = openai.OpenAI(api_key=config.OPENAI_API_KEY)

    def ask(self, prompt):
        try:
            response = self.client.chat.completions.create(
                model="gpt-4o", # Or "gpt-3.5-turbo" for lower cost
                messages=[
                    {"role": "system", "content": "You are Jarvis, a helpful system assistant. Keep responses concise."},
                    {"role": "user", "content": prompt}
                ]
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"I encountered an error connecting to my brain: {e}"