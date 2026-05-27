"""
Optional voice layer.
- pyttsx3       → speak Ron's replies locally
- SpeechRecognition → capture mic input
Install with: pip install pyttsx3 SpeechRecognition pyaudio
"""
import pyttsx3
import speech_recognition as sr

_engine = pyttsx3.init()
_engine.setProperty("rate", 165)
_engine.setProperty("volume", 1.0)


def ron_speak(text: str):
    _engine.say(text)
    _engine.runAndWait()


def listen(timeout: int = 5) -> str | None:
    r = sr.Recognizer()
    with sr.Microphone() as source:
        r.adjust_for_ambient_noise(source, duration=0.5)
        try:
            audio = r.listen(source, timeout=timeout)
            return r.recognize_google(audio)
        except sr.WaitTimeoutError:
            return None
        except sr.UnknownValueError:
            return None
