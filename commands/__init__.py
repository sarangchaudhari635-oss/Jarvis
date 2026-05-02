import os
import webbrowser

class CommandRouter:
    def __init__(self):
        self.commands = {
            "open chrome": lambda: self.open_link("https://google.com", "Google"),
            "open youtube": lambda: self.open_link("https://youtube.com", "YouTube"),
            "notepad": self.open_notepad,
            "time": self.get_time
        }

    def open_link(self, url, name):
        webbrowser.open(url)
        return f"Opening {name} for you, Sir."

    def open_notepad(self):
        # Using 'start' on windows to not block the thread
        os.system("start notepad")
        return "Launching Notepad. All systems nominal."

    def get_time(self):
        from datetime import datetime
        return f"The current time is {datetime.now().strftime('%H:%M')}, Sir."

    def find_command(self, text):
        cleaned_text = text.lower().strip()
        for key in self.commands:
            if key in cleaned_text:
                return self.commands[key]
        return None