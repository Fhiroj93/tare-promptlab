/** Words that show something about tokens when you put them on the board. */
export const words = ["unbelievable", "strawberry", "Thiruvananthapuram", "1234567", "👩‍🚀"] as const;

/** One question in four languages. */
export const sentences = [
  { language: "English", code: "en", text: "Where is the nearest railway station?" },
  { language: "Hindi", code: "hi", text: "सबसे नज़दीकी रेलवे स्टेशन कहाँ है?" },
  { language: "Telugu", code: "te", text: "దగ్గరలోని రైల్వే స్టేషన్ ఎక్కడ ఉంది?" },
  { language: "Tamil", code: "ta", text: "அருகிலுள்ள ரயில் நிலையம் எங்கே உள்ளது?" },
] as const;
