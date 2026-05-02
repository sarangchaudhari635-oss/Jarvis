from voice import VoiceEngine
from commands import CommandRouter
from brain import AIClient 
import config

def run_jarvis():
    voice = VoiceEngine()
    router = CommandRouter()
    
    voice.speak("Systems online. How can I help?")
    
    while True:
        command_text = voice.listen().lower()
        if not command_text: continue
        
        print(f"You said: {command_text}")

        # 1. Check for exit
        if "goodbye" in command_text:
            voice.speak("Shutting down. Goodbye.")
            break

        # 2. Try System Commands first (Fast)
        action = router.find_command(command_text)
        if action:
            response = action()
            if response: voice.speak(response)
        
        # 3. Fallback to AI Brain (Smart)
        else:
            # result = ai_client.ask(command_text)
            voice.speak("Checking my database...") 
            # (Insert OpenAI call here)

if __name__ == "__main__":
    run_jarvis()