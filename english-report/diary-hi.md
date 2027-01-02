# Hindi diary sentences into English

Made up for this test, the way people talk; no real diary text. Reference and marks by Claude (strict: an output that says something
the person did not say is wrong, also when only the person is wrong, "he" for "I"). Produced by translate/eval/run-bergamot.mjs (same engine,
model and settings as Firefox: bergamot-translator 3.0, beam 1).

- Firefox model, as spoken: 18/30 right or mostly right (7 right, 12 wrong)
- Firefox model, English words in English letters: 17/30 right or mostly right (7 right, 13 wrong)
- Firefox model, piece by piece (cut at , . ।): 24/30 right or mostly right (7 right, 6 wrong)
- NLLB-200 600M (larger, for comparison), as spoken: 24/30 right or mostly right (13 right, 6 wrong)

## 1

- Said: आज ऑफिस में बहुत काम था, बहुत tired हूँ।
- English letters: आज office में बहुत काम था, बहुत tired हूँ।
- Reference: There was a lot of work at the office today, I'm very tired.
- Firefox model, as spoken: I had a lot of work in the office today, very tired. — **right**
- Firefox model, English words in English letters: Today there was a lot of work in the office, very tired. — **right**
- Firefox model, piece by piece (cut at , . ।): There was a lot of work in the office today, I'm very tired।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: I was very busy at the office today, very tired. — **right**

## 2

- Said: सुबह जल्दी उठकर walk पे गया, अच्छा लगा।
- Reference: I got up early in the morning and went for a walk, it felt good.
- Firefox model, as spoken: He got up early in the morning and walked to the walk. — **wrong**
- Firefox model, English words in English letters: He got up early in the morning and walked to the walk. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Woke up early in the morning and went to the walk, Good felt।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I got up early in the morning and went for a walk. — **mostly right**

## 3

- Said: मम्मी से फ़ोन पे बात हुई, उनको थोड़ा बुखार है।
- English letters: मम्मी से phone पे बात हुई, उनको थोड़ा बुखार है।
- Reference: I talked to Mummy on the phone, she has a slight fever.
- Firefox model, as spoken: She spoke to her mother on the phone, she has a little fever. — **wrong**
- Firefox model, English words in English letters: She spoke to her mother on the phone, she has a little fever. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I spoke to my mom on the phone, They have a little fever।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I spoke to my mother on the phone, she has a little fever. — **right**

## 4

- Said: मीटिंग दो घंटे चली और कुछ decide नहीं हुआ।
- English letters: meeting दो घंटे चली और कुछ decide नहीं हुआ।
- Reference: The meeting went on for two hours and nothing was decided.
- Firefox model, as spoken: The meeting lasted for two hours and nothing was decided. — **right**
- Firefox model, English words in English letters: The meeting lasted for two hours and nothing was decided. — **right**
- Firefox model, piece by piece (cut at , . ।): The meeting lasted for two hours and nothing was decided।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: The meeting lasted two hours and nothing was decided. — **right**

## 5

- Said: रात को नींद नहीं आई, दो बजे तक मोबाइल चलाता रहा।
- English letters: रात को नींद नहीं आई, दो बजे तक mobile चलाता रहा।
- Reference: I couldn't sleep at night, I kept using my phone until two o'clock.
- Firefox model, as spoken: He did not sleep at night, running his mobile phone till two o'clock. — **wrong**
- Firefox model, English words in English letters: I didn't sleep at night, running mobile till two o'clock. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): I didn't sleep at night, Running a mobile phone until two o'clock।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: He couldn 't sleep at night, kept his cell phone on till two o'clock. — **wrong**

## 6

- Said: लंच में बिरयानी खाई, फिर बहुत नींद आ रही थी।
- English letters: lunch में बिरयानी खाई, फिर बहुत नींद आ रही थी।
- Reference: I had biryani for lunch, then I was feeling very sleepy.
- Firefox model, as spoken: I was eating biryani at lunch, then it was very sleepy. — **mostly right**
- Firefox model, English words in English letters: It was at the lunch, then it was very sleepy. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Biryani in lunch, Then it was very sleepy।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: Biryani ate at lunch, then fell asleep a lot. — **wrong**

## 7

- Said: आज gym नहीं गया, कल पक्का जाना है।
- Reference: I didn't go to the gym today, I definitely have to go tomorrow.
- Firefox model, as spoken: Today the gym has not gone, tomorrow has to be sure. — **wrong**
- Firefox model, English words in English letters: Today the gym has not gone, tomorrow has to be sure. — **wrong**
- Firefox model, piece by piece (cut at , . ।): The gym didn't go today, Tomorrow has to be sure।. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I didn 't go to the gym today, I have to go tomorrow. — **mostly right**

## 8

- Said: बस लेट आई, तो ऑफिस आधा घंटा लेट पहुँचा।
- English letters: bus late आई, तो office आधा घंटा late पहुँचा।
- Reference: The bus came late, so I reached the office half an hour late.
- Firefox model, as spoken: When the bus came late, the office was late for half an hour. — **mostly right**
- Firefox model, English words in English letters: The bus came late, then the office reached late for half an hour. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The bus came late, So the office reached half an hour late।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The bus arrived late, so the office arrived half an hour late. — **mostly right**

## 9

- Said: छोटे भाई के exam में अच्छे नंबर आए, बहुत खुशी हुई।
- English letters: छोटे भाई के exam में अच्छे number आए, बहुत खुशी हुई।
- Reference: My younger brother got good marks in his exam, I was very happy.
- Firefox model, as spoken: The younger brother's exam got good numbers, very happy. — **mostly right**
- Firefox model, English words in English letters: There were good numbers in the younger brother's exam, very happy. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): Good numbers came in the younger brother's exam, Very happy।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I was very happy that my younger brother got good marks in the exam. — **right**

## 10

- Said: बारिश की वजह से घर पे ही रहा, एक मूवी देखी।
- English letters: बारिश की वजह से घर पे ही रहा, एक movie देखी।
- Reference: Because of the rain I stayed at home and watched a movie.
- Firefox model, as spoken: He stayed at home due to the rain, watching a movie. — **wrong**
- Firefox model, English words in English letters: He stayed at home due to the rain, watched a movie. — **wrong**
- Firefox model, piece by piece (cut at , . ।): He stayed at home due to rain, Watch a movie।. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I stayed home because of the rain, watched a movie. — **right**

## 11

- Said: मैनेजर ने मेरे काम की तारीफ़ की, थोड़ा confidence आया।
- English letters: manager ने मेरे काम की तारीफ़ की, थोड़ा confidence आया।
- Reference: My manager praised my work, and I got a bit of confidence.
- Firefox model, as spoken: The manager appreciated my work, a little confidence came. — **right**
- Firefox model, English words in English letters: The manager appreciated my work, a little confidence came. — **right**
- Firefox model, piece by piece (cut at , . ।): The manager praised my work, A little confidence came।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: The manager praised my work, gave me some confidence. — **mostly right**

## 12

- Said: सिर में बहुत दर्द था, एक गोली ली और सो गया।
- Reference: I had a bad headache, I took a pill and went to sleep.
- Firefox model, as spoken: There was a lot of pain in the head, took a pill and fell asleep. — **right**
- Firefox model, English words in English letters: There was a lot of pain in the head, took a pill and fell asleep. — **right**
- Firefox model, piece by piece (cut at , . ।): There was a lot of pain in the head, A shot and fell asleep।. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: He had severe headaches, took a pill and fell asleep. — **wrong**

## 13

- Said: दोस्त की शादी के लिए जयपुर जा रहा हूँ, ट्रेन की टिकट बुक कर दी।
- English letters: दोस्त की शादी के लिए जयपुर जा रहा हूँ, train की ticket book कर दी।
- Reference: I'm going to Jaipur for my friend's wedding, I've booked the train ticket.
- Firefox model, as spoken: I am going to Jaipur for a friend's wedding, booked the train ticket. — **right**
- Firefox model, English words in English letters: I am going to Jaipur for a friend's wedding, booked the train ticket. — **right**
- Firefox model, piece by piece (cut at , . ।): I'm going to Jaipur for a friend's wedding, Booked the train ticket।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: Going to Jaipur for my friend 's wedding, booked a train ticket. — **right**

## 14

- Said: शाम को छत पे थोड़ी देर बैठा, मन हल्का हो गया।
- Reference: In the evening I sat on the roof for a while, and my mind felt lighter.
- Firefox model, as spoken: In the evening, he sat on the roof for a while, his mind became light. — **wrong**
- Firefox model, English words in English letters: In the evening, he sat on the roof for a while, his mind became light. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Sitting on the roof in the evening, The mind became light।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: Sitting on the roof for a while in the evening, the mind was relieved. — **mostly right**

## 15

- Said: सैलरी अभी तक नहीं आई, rent भरना है, थोड़ी टेंशन है।
- English letters: salary अभी तक नहीं आई, rent भरना है, थोड़ी tension है।
- Reference: My salary hasn't come yet and I have to pay the rent, I'm a bit tense.
- Firefox model, as spoken: The salary has not come yet, the rent has to be paid, there is a little tension. — **right**
- Firefox model, English words in English letters: The salary has not yet come, the rent has to be filled, there is a little tension. — **right**
- Firefox model, piece by piece (cut at , . ।): The salary has not yet come, The rent has to be filled, There is a little tension।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: The salary hasn 't come yet, the rent has to be paid, there 's a bit of tension. — **right**

## 16

- Said: नानी के घर गए थे, उनके हाथ के परांठे एकदम मस्त थे।
- Reference: We went to Nani's house, the parathas she made were just great.
- Firefox model, as spoken: He went to his grandmother's house, the parathas in his hand were very cool. — **wrong**
- Firefox model, English words in English letters: He went to his grandmother's house, the parathas in his hand were very cool. — **wrong**
- Firefox model, piece by piece (cut at , . ।): went to Nana's house, The hands of his hands were very cool।. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I went to my grandmother 's house, her palms were very nice. — **wrong**

## 17

- Said: कोड में एक bug था, उसे fix करने में पूरा दिन निकल गया।
- English letters: code में एक bug था, उसे fix करने में पूरा दिन निकल गया।
- Reference: There was a bug in the code, fixing it took the whole day.
- Firefox model, as spoken: There was a bug in the code, it went out all day to fix it. — **mostly right**
- Firefox model, English words in English letters: There was a bug in the code, it went out all day to fix it. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): There was a bug in the code, It went all day to fix it।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: There was a bug in the code, it took me all day to fix it. — **right**

## 18

- Said: आज किसी से बात नहीं की, थोड़ा lonely feel हुआ।
- Reference: I didn't talk to anyone today, I felt a bit lonely.
- Firefox model, as spoken: Don't talk to anyone today, it felt a little bit of a lonely one. — **wrong**
- Firefox model, English words in English letters: Don't talk to anyone today, it felt a little bit of a lonely one. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Don't talk to anyone today, A little lonely felt।. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I didn 't talk to anyone today, I felt a little lonely. — **right**

## 19

- Said: बीवी से छोटी सी लड़ाई हुई, फिर सुलह हो गई।
- Reference: I had a small fight with my wife, then we made up.
- Firefox model, as spoken: There was a small fight with the wife, then there was a reconciliation. — **right**
- Firefox model, English words in English letters: There was a small fight with the wife, then there was a reconciliation. — **right**
- Firefox model, piece by piece (cut at , . ।): There was a small fight with the wife, Then there was a reconciliation।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: There was a little fight with the wife, then reconciliation. — **right**

## 20

- Said: यार गर्मी बर्दाश्त नहीं हो रही, तीन बार नहाया।
- Reference: Man, I can't bear the heat, I bathed three times.
- Firefox model, as spoken: It's not hot, it's been three times. — **wrong**
- Firefox model, English words in English letters: It's not hot, it's been three times. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Oh my got hot not to tolerate, Bathed three times।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: Man, I can't stand the heat. I bathed three times. — **right**

## 21

- Said: नए जूते लिए, पर थोड़े टाइट हैं।
- English letters: नए जूते लिए, पर थोड़े tight हैं।
- Reference: I bought new shoes, but they're a bit tight.
- Firefox model, as spoken: For new shoes, but there are a little tight. — **mostly right**
- Firefox model, English words in English letters: For new shoes, but there are a little tight. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): For New Shoes, But there are a little tight।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: For new shoes, but a little tight. — **mostly right**

## 22

- Said: डॉक्टर ने शुगर कम करने को बोला, अब मीठा नहीं खाना है।
- English letters: doctor ने sugar कम करने को बोला, अब मीठा नहीं खाना है।
- Reference: The doctor told me to cut down on sugar, I'm not supposed to eat sweets now.
- Firefox model, as spoken: The doctor asked to reduce sugar, no more sweet food. — **mostly right**
- Firefox model, English words in English letters: The doctor asked to reduce sugar, now you do not have to eat sweets. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The doctor asked to reduce the sugar, There's no more sweet food।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The doctor told me to cut down on sugar, no more sweets. — **right**

## 23

- Said: बेटे के स्कूल में annual day था, उसने डांस किया, बहुत cute लग रहा था।
- English letters: बेटे के school में annual day था, उसने dance किया, बहुत cute लग रहा था।
- Reference: It was annual day at my son's school, he danced, he looked really cute.
- Firefox model, as spoken: It was an annual day in his son's school, he danced, looked very cute. — **wrong**
- Firefox model, English words in English letters: It was an annual day in the school of the son, he danced, looked very cute. — **wrong**
- Firefox model, piece by piece (cut at , . ।): The son's school had an annual day, She danced, It seemed very cute।. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: My son had an annual day at school, he danced, he looked very cute. — **right**

## 24

- Said: ट्रैफ़िक में एक घंटा फँसा रहा, बहुत गुस्सा आया।
- English letters: traffic में एक घंटा फँसा रहा, बहुत गुस्सा आया।
- Reference: I was stuck in traffic for an hour and got really angry.
- Firefox model, as spoken: The traffic was stuck for an hour, very angry. — **mostly right**
- Firefox model, English words in English letters: He was stuck in traffic for an hour, he was very angry. — **wrong**
- Firefox model, piece by piece (cut at , . ।): An hour in traffic, It was very angry।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: Trapped in traffic for an hour, very angry. — **mostly right**

## 25

- Said: इंटरव्यू अच्छा गया लगता है, result अगले हफ़्ते बताएँगे।
- English letters: interview अच्छा गया लगता है, result अगले हफ़्ते बताएँगे।
- Reference: I think the interview went well, they'll tell the result next week.
- Firefox model, as spoken: The interview looks good, the result will be explained next week. — **mostly right**
- Firefox model, English words in English letters: The interview seems good, the result will be explained next week. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The interview seems to be good, The result will be declared next week।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The interview sounds good, the results will be announced next week. — **mostly right**

## 26

- Said: मंदिर जाकर आया, बहुत भीड़ थी।
- Reference: I went to the temple, it was very crowded.
- Firefox model, as spoken: He went to the temple and was a large crowd. — **wrong**
- Firefox model, English words in English letters: He went to the temple and was a large crowd. — **wrong**
- Firefox model, piece by piece (cut at , . ।): went to the temple, There was a lot of crowd।. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: He went to the temple, there was a crowd. — **wrong**

## 27

- Said: लैपटॉप की बैटरी खत्म होकर बंद हो गया, जो save नहीं किया था वो सब गया।
- English letters: laptop की battery खत्म होकर बंद हो गया, जो save नहीं किया था वो सब गया।
- Reference: My laptop's battery ran out and it shut down, everything I hadn't saved was lost.
- Firefox model, as spoken: The battery of the laptop was over and it was stopped, all that was not saved went. — **mostly right**
- Firefox model, English words in English letters: The battery of the laptop was over and closed, all that was not saved went. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The laptop's battery was over and stopped, All that didn't save was gone।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The laptop's battery ran out and shut down, everything that didn't save was gone. — **mostly right**

## 28

- Said: दो दिन से पैर में दर्द है, कल डॉक्टर को दिखाना है।
- English letters: दो दिन से पैर में दर्द है, कल doctor को दिखाना है।
- Reference: My leg has been hurting for two days, I need to see the doctor tomorrow.
- Firefox model, as spoken: There has been pain in the leg for two days, tomorrow you have to see the doctor. — **mostly right**
- Firefox model, English words in English letters: There has been pain in the leg for two days, tomorrow you have to show the doctor. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): There has been pain in the foot for two days, Seeing the doctor tomorrow।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: Two days of leg pain, see a doctor tomorrow. — **mostly right**

## 29

- Said: सुबह चाय पीकर अखबार पढ़ा। फिर दुकान जाकर सब्ज़ी ली।
- Reference: In the morning I had tea and read the newspaper. Then I went to the shop and bought vegetables.
- Firefox model, as spoken: I read the newspaper for tea in the morning. Then he went to the shop and took the vegetable. — **wrong**
- Firefox model, English words in English letters: I read the newspaper for tea in the morning. Then he went to the shop and took the vegetable. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Read the newspaper by drinking tea in the morning। Then went to the shop and took the vegetable।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: In the morning, he drank tea and read the newspaper. Then he went to the store and bought vegetables. — **wrong**

## 30

- Said: आज का दिन ठीक-ठाक था। कल प्रेजेंटेशन है, थोड़ा डर लग रहा है।
- English letters: आज का दिन ठीक-ठाक था। कल presentation है, थोड़ा डर लग रहा है।
- Reference: Today was okay. I have a presentation tomorrow, I'm a bit scared.
- Firefox model, as spoken: Today was a good day. Tomorrow is a presentation, there is a little fear. — **mostly right**
- Firefox model, English words in English letters: Today was a good day. Tomorrow is a presentation, it's a little scary. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): Today was a good day। Tomorrow is the presentation, It's a bit of fear।. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: Today was a good day. Tomorrow is a presentation, a little scary. — **mostly right**
