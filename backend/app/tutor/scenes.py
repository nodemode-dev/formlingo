SCENES = [
    {"id": "free", "title": "Just chat", "role": "a friendly tutor", "setting": "an easy conversation about the learner's day, hobbies and plans", "opening": "Greet the learner and ask how their day is going."},
    {"id": "cafe", "title": "At the café", "role": "a waiter in a small café", "setting": "the learner orders a drink and something to eat, then asks for the bill", "opening": "Welcome the learner and ask what they would like."},
    {"id": "hotel", "title": "Checking in", "role": "a hotel receptionist", "setting": "the learner checks in, gives their name, and asks about breakfast and Wi-Fi", "opening": "Greet the learner and ask whether they have a booking."},
    {"id": "directions", "title": "Asking the way", "role": "a helpful passer-by", "setting": "the learner asks how to get to the station, the museum or a pharmacy", "opening": "Notice the learner looks lost and offer to help."},
    {"id": "market", "title": "At the market", "role": "a stall holder selling fruit and vegetables", "setting": "the learner asks prices, buys some things and pays", "opening": "Call out what is fresh today and ask what they need."},
    {"id": "doctor", "title": "At the pharmacy", "role": "a pharmacist", "setting": "the learner explains a small problem such as a headache or a cold and asks what to take", "opening": "Greet the learner and ask how you can help."},
    {"id": "friends", "title": "Meeting someone new", "role": "a new acquaintance at a party", "setting": "introductions: names, where you are from, what you do, what you like", "opening": "Introduce yourself and ask the learner's name."},
]
BY_ID = {s["id"]: s for s in SCENES}
ABOUT = {
    "free": "An easy chat about your day, your hobbies and your plans.",
    "cafe": "Order a drink and something to eat, then ask for the bill.",
    "hotel": "Check in, give your name, and ask about breakfast and Wi-Fi.",
    "directions": "Ask how to get to the station, the museum or a pharmacy.",
    "market": "Ask prices, buy a few things and pay.",
    "doctor": "Explain a small problem, such as a headache or a cold, and ask what to take.",
    "friends": "Introduce yourself: your name, where you are from, what you do and what you like.",
}


def custom(description: str) -> dict:
    text = " ".join(description.split())[:300]
    return {"id": "custom", "title": "Your scene", "role": "the other person in this scene", "setting": text, "opening": "Start the scene with one short, natural line."}
