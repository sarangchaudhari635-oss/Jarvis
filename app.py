from flask import Flask, render_template, request, jsonify
from commands import CommandRouter
from brain import AIClient
from datetime import datetime
import config
import os
import threading

app = Flask(__name__)
router = CommandRouter()

# Track conversation history for the session
conversation_history = []

def process_command(command_text):
    """Process a command and return the response."""
    command_text = command_text.lower().strip()
    print(f"[PROCESS] Received input: '{command_text}'")
    
    if not command_text:
        return {"response": "I didn't catch that. Could you try again?", "type": "info"}
    
    # Check for exit/goodbye
    if any(word in command_text for word in ["goodbye", "exit", "quit"]):
        return {"response": "Shutting down systems. Goodbye, Sir.", "type": "farewell"}
    
    # Check for greeting
    if any(word in command_text for word in ["hello", "hi", "hey", "good morning", "good evening"]):
        return {"response": "Hello, Sir. All systems are operational. How may I assist you?", "type": "greeting"}
    
    # Check for status
    if any(word in command_text for word in ["status", "how are you", "systems"]):
        return {"response": "All systems nominal. Processor load is minimal. Ready for instructions.", "type": "status"}
    
    # Try system commands (Fast)
    print(f"[PROCESS] Checking system commands for: '{command_text}'")
    action = router.find_command(command_text)
    if action:
        try:
            print(f"[PROCESS] System command matched. Executing...")
            response_text = action()
            print(f"[PROCESS] Execution successful: {response_text}")
            return {"response": response_text, "type": "command"}
        except Exception as e:
            print(f"[PROCESS] Execution error: {str(e)}")
            return {"response": f"I encountered an error executing that command: {str(e)}", "type": "error"}
    
    # Fallback to AI Brain (Smart)
    print(f"[PROCESS] No system command matched. Falling back to AI Brain...")
    try:
        ai_client = AIClient()
        result = ai_client.ask(command_text)
        return {"response": result, "type": "ai"}
    except Exception as e:
        print(f"[PROCESS] AI Brain error: {str(e)}")
        return {"response": "My neural networks are currently non-responsive. Please verify my configurations.", "type": "error"}

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/command", methods=["POST"])
def handle_command():
    data = request.get_json()
    command_text = data.get("command", "")
    
    # Add user message to history
    timestamp = datetime.now().strftime("%H:%M:%S")
    conversation_history.append({
        "role": "user",
        "text": command_text,
        "time": timestamp
    })
    
    # Process the command
    result = process_command(command_text)
    
    # Add Jarvis response to history
    conversation_history.append({
        "role": "jarvis",
        "text": result["response"],
        "time": datetime.now().strftime("%H:%M:%S"),
        "type": result["type"]
    })
    
    return jsonify({
        "response": result["response"],
        "type": result["type"],
        "timestamp": datetime.now().strftime("%H:%M:%S")
    })

@app.route("/api/history", methods=["GET"])
def get_history():
    return jsonify({"history": conversation_history})

@app.route("/api/status", methods=["GET"])
def get_status():
    return jsonify({
        "status": "online",
        "assistant_name": config.ASSISTANT_NAME,
        "commands_available": list(router.commands.keys()),
        "ai_enabled": bool(config.OPENAI_API_KEY),
        "uptime": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    })

if __name__ == "__main__":
    print(f"\n{'='*50}")
    print(f"  {config.ASSISTANT_NAME} Web Interface - DEBUG MODE")
    print(f"  Access: http://localhost:5000")
    print(f"{'='*50}\n")
    app.run(debug=False, host="0.0.0.0", port=5000)
