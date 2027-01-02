# Tamil diary sentences into English

Made up for this test, the way people talk; no real diary text. Reference and marks by Claude (strict: an output that says something
the person did not say is wrong, also when only the person is wrong, "he" for "I"). Produced by translate/eval/run-bergamot.mjs (same engine,
model and settings as Firefox: bergamot-translator 3.0, beam 1).

- Firefox model, as spoken: 18/30 right or mostly right (4 right, 12 wrong)
- Firefox model, after rewriting by hand in written Tamil: 26/30 right or mostly right (12 right, 4 wrong)
- Firefox model, English words in English letters: 17/30 right or mostly right (4 right, 13 wrong)
- Firefox model, piece by piece (cut at , . ।): 17/30 right or mostly right (7 right, 13 wrong)
- NLLB-200 600M (larger, for comparison), as spoken: 19/30 right or mostly right (9 right, 11 wrong)

## 1

- Said: இன்னைக்கு ஆபீஸ்ல ரொம்ப வேலை, tired ஆ இருக்கு.
- Written Tamil: இன்று அலுவலகத்தில் நிறைய வேலை, சோர்வாக இருக்கிறது.
- English letters: இன்னைக்கு office ல ரொம்ப வேலை, tired ஆ இருக்கு.
- Reference: Lots of work at the office today, I'm tired.
- Firefox model, as spoken: I'm tired and busy with the office today. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: I'd be tired of a lot of work in the office today. — **mostly right**
- Firefox model, English words in English letters: I'd be very tired and busy in the office. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): A lot to work in the office today, It'ra is tired. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I'm very busy at the office today, and I'm tired. — **right**

## 2

- Said: காலைல சீக்கிரம் எந்திரிச்சு walking போனேன், நல்லா இருந்துச்சு.
- Written Tamil: காலையில் சீக்கிரம் எழுந்து நடைப்பயிற்சிக்குப் போனேன், நன்றாக இருந்தது.
- Reference: I got up early in the morning and went for a walk, it felt good.
- Firefox model, as spoken: I was walking early in the morning, and it was good. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: I got up early in the morning and went for a walk, and it was good. — **right**
- Firefox model, English words in English letters: I was walking early in the morning, and it was good. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): I was walking early in the morning, It was good. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I went for a walk early in the morning, and it was fine. — **mostly right**

## 3

- Said: அம்மா கிட்ட ஃபோன்ல பேசினேன், அவங்களுக்கு கொஞ்சம் காய்ச்சல்னு சொன்னாங்க.
- Written Tamil: அம்மாவிடம் தொலைபேசியில் பேசினேன், அவருக்குக் கொஞ்சம் காய்ச்சல் என்று சொன்னார்.
- English letters: அம்மா கிட்ட phone ல பேசினேன், அவங்களுக்கு கொஞ்சம் காய்ச்சல்னு சொன்னாங்க.
- Reference: I talked to Amma on the phone, she said she has a slight fever.
- Firefox model, as spoken: I spoke to my mother on the phone and told her she had a little fever. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I spoke to my mother on the phone and told her she had a little fever. — **wrong**
- Firefox model, English words in English letters: I spoke to my mother on the phone and told her she had a little fever. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I spoke to my mother on the phone, They told them they had a little fever. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I talked to my mom on the phone, and she told them she had a little fever. — **wrong**

## 4

- Said: மீட்டிங் ரெண்டு மணி நேரம் போச்சு, ஒண்ணுமே முடிவு பண்ணல.
- Written Tamil: கூட்டம் இரண்டு மணி நேரம் நடந்தது, எதுவுமே முடிவு செய்யவில்லை.
- English letters: meeting ரெண்டு மணி நேரம் போச்சு, ஒண்ணுமே முடிவு பண்ணல.
- Reference: The meeting went on for two hours and nothing was decided.
- Firefox model, as spoken: The meeting went on for two hours, and it didn't end. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: The meeting lasted two hours and nothing was decided. — **right**
- Firefox model, English words in English letters: The meeting went on for two hours and it didn't end. — **wrong**
- Firefox model, piece by piece (cut at , . ।): It's two hours long after the meeting, Nothing to decide. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: The meeting lasted two hours, and no decision was made. — **right**

## 5

- Said: ராத்திரி சரியா தூக்கம் வரல, ரெண்டு மணி வரைக்கும் மொபைல் பாத்துட்டு இருந்தேன்.
- Written Tamil: இரவு சரியாகத் தூக்கம் வரவில்லை, இரண்டு மணி வரை கைபேசியைப் பார்த்துக்கொண்டிருந்தேன்.
- English letters: ராத்திரி சரியா தூக்கம் வரல, ரெண்டு மணி வரைக்கும் mobile பாத்துட்டு இருந்தேன்.
- Reference: I couldn't sleep properly last night, I was looking at my phone until two o'clock.
- Firefox model, as spoken: I didn't sleep well at night, and I was on my phone for two hours. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I couldn't sleep well at night, and I was on my phone for two hours. — **wrong**
- Firefox model, English words in English letters: I didn't sleep well at night, and I was on my mobile phone for two hours. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I don't sleep well at night, I was on my phone for two hours. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I couldn't sleep well at night, and I watched my cell phone until two o'clock. — **right**

## 6

- Said: லஞ்ச்க்கு பிரியாணி சாப்பிட்டேன், அப்புறம் ரொம்ப தூக்கமா இருந்துச்சு.
- Written Tamil: மதிய உணவுக்கு பிரியாணி சாப்பிட்டேன், பிறகு மிகவும் தூக்கமாக இருந்தது.
- English letters: lunch க்கு பிரியாணி சாப்பிட்டேன், அப்புறம் ரொம்ப தூக்கமா இருந்துச்சு.
- Reference: I had biryani for lunch, and afterwards I felt very sleepy.
- Firefox model, as spoken: I ate a lion and then I was very sleeping. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I ate biryani for lunch and then slept very well. — **wrong**
- Firefox model, English words in English letters: I ate a t-sin for lunch and then I was very sleeping. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I ate lion on the lunch, And then it was a lot of sleep. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I had breakfast, and then I fell asleep. — **wrong**

## 7

- Said: இன்னைக்கு gym போகல, நாளைக்கு கண்டிப்பா போகணும்.
- Written Tamil: இன்று உடற்பயிற்சிக் கூடத்துக்குப் போகவில்லை, நாளை கண்டிப்பாகப் போக வேண்டும்.
- Reference: I didn't go to the gym today, I must definitely go tomorrow.
- Firefox model, as spoken: I'm not going to go to the gym today, I'm going tomorrow. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: I didn't go to the gym today, I had to go tomorrow. — **mostly right**
- Firefox model, English words in English letters: I'm not going to go to the gym today, I'm going tomorrow. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): I'm not going to the gym today, I'll definitely be going tomorrow. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: I don't go to the gym today, I have to go tomorrow. — **mostly right**

## 8

- Said: பஸ் லேட்டா வந்துச்சு, அதனால ஆபீஸ்க்கு அரை மணி நேரம் லேட்.
- Written Tamil: பேருந்து தாமதமாக வந்தது, அதனால் அலுவலகத்துக்கு அரை மணி நேரம் தாமதம்.
- English letters: bus late ஆ வந்துச்சு, அதனால office க்கு அரை மணி நேரம் late.
- Reference: The bus came late, so I was half an hour late to the office.
- Firefox model, as spoken: The bus arrived late, so it was half an hour late for the office. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: The bus arrived late, so it was half an hour late for the office. — **mostly right**
- Firefox model, English words in English letters: The bus is late, so it's half an hour late for the office. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The bus arrived late, So it's half an hour late for the office. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The bus is late, so it's half an hour late to Addis. — **wrong**

## 9

- Said: தம்பி exam ல நல்ல மார்க் வாங்கிருக்கான், ரொம்ப சந்தோஷம்.
- Written Tamil: தம்பி தேர்வில் நல்ல மதிப்பெண் வாங்கியிருக்கிறான், மிகவும் மகிழ்ச்சி.
- English letters: தம்பி exam ல நல்ல mark வாங்கிருக்கான், ரொம்ப சந்தோஷம்.
- Reference: My younger brother got good marks in his exam, I'm very happy.
- Firefox model, as spoken: I'm glad my brother took a good exam. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: I'm very happy that my brother has scored well in the exam. — **right**
- Firefox model, English words in English letters: I'm glad my brother has received a good mark on the exam. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): My brother had a good mark in the exam, Very happy. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: My brother got a good grade in the exam, I'm very happy. — **right**

## 10

- Said: மழை பெஞ்சதால வீட்லயே இருந்துட்டேன், ஒரு படம் பாத்தேன்.
- Written Tamil: மழை பெய்ததால் வீட்டிலேயே இருந்துவிட்டேன், ஒரு படம் பார்த்தேன்.
- Reference: Because it rained I stayed at home and watched a movie.
- Firefox model, as spoken: I was at home because of the rain, and I saw a movie. — **right**
- Firefox model, after rewriting by hand in written Tamil: I stayed home because it was raining and I saw a movie. — **right**
- Firefox model, English words in English letters: I was at home because of the rain, and I saw a movie. — **right**
- Firefox model, piece by piece (cut at , . ।): I stayed at home because of the rain, I saw a movie. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: I was at the rainbow house, watching a movie. — **wrong**

## 11

- Said: மேனேஜர் என் work ஐ appreciate பண்ணாரு, கொஞ்சம் confidence வந்துச்சு.
- Written Tamil: மேலாளர் என் வேலையைப் பாராட்டினார், கொஞ்சம் நம்பிக்கை வந்தது.
- English letters: manager என் work ஐ appreciate பண்ணாரு, கொஞ்சம் confidence வந்துச்சு.
- Reference: My manager appreciated my work, and I got a bit of confidence.
- Firefox model, as spoken: The manager appreciates my work, and I've had a bit of confidence. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: The manager appreciated my work and got a little confidence. — **mostly right**
- Firefox model, English words in English letters: I'll appreciate the manager's work and I'll have some confidence. — **wrong**
- Firefox model, piece by piece (cut at , . ।): The manager appreciate my work, There's a little confidence. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The manager doesn't appreciate my work, I'm getting a little confident. — **wrong**

## 12

- Said: தலைவலி ரொம்ப அதிகமா இருந்துச்சு, ஒரு டேப்லெட் போட்டுட்டு படுத்துட்டேன்.
- Written Tamil: தலைவலி மிகவும் அதிகமாக இருந்தது, ஒரு மாத்திரை போட்டுவிட்டுப் படுத்துவிட்டேன்.
- English letters: தலைவலி ரொம்ப அதிகமா இருந்துச்சு, ஒரு tablet போட்டுட்டு படுத்துட்டேன்.
- Reference: My headache was really bad, I took a tablet and lay down.
- Firefox model, as spoken: The headache was so high that I put on a tablet and went to sleep. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: The headache was so high that I put on a tablet and went to sleep. — **mostly right**
- Firefox model, English words in English letters: The headache was so high that I put on a tablet and went to sleep. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): Headache is very high, I put on a tablet and went to sleep. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The headache was so severe, I took a tablet. — **mostly right**

## 13

- Said: நண்பனோட கல்யாணத்துக்கு மதுரை போறேன், ட்ரெயின் டிக்கெட் புக் பண்ணிட்டேன்.
- Written Tamil: நண்பனின் திருமணத்துக்கு மதுரைக்குப் போகிறேன், ரயில் பயணச்சீட்டு பதிவு செய்துவிட்டேன்.
- English letters: நண்பனோட கல்யாணத்துக்கு மதுரை போறேன், train ticket book பண்ணிட்டேன்.
- Reference: I'm going to Madurai for my friend's wedding, I've booked the train ticket.
- Firefox model, as spoken: I am going to Madurai for a friend's wedding and I have booked a train ticket. — **right**
- Firefox model, after rewriting by hand in written Tamil: I am going to Madurai for a friend's wedding and I have booked a train ticket. — **right**
- Firefox model, English words in English letters: I'm going to Madurai for a friend's wedding and I'm going to book a train ticket. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I am going to Madurai for a friend's wedding, I bought a train ticket. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I'm going to Madurai for my friend's wedding and I've booked a train ticket. — **right**

## 14

- Said: ஈவினிங் பீச்ல கொஞ்ச நேரம் உக்காந்திருந்தேன், மனசு லேசா இருந்துச்சு.
- Written Tamil: மாலையில் கடற்கரையில் கொஞ்ச நேரம் உட்கார்ந்திருந்தேன், மனம் லேசாக இருந்தது.
- English letters: evening beach ல கொஞ்ச நேரம் உக்காந்திருந்தேன், மனசு லேசா இருந்துச்சு.
- Reference: In the evening I sat on the beach for a while, and my mind felt light.
- Firefox model, as spoken: I was sitting in the evening for a while, and my mind was swolle. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I sat on the beach for a while in the evening, and my mind was light. — **right**
- Firefox model, English words in English letters: I stayed on the beach for a while in the evening, and it was heartbreaking. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I was sitting in the evening for a while, My mind is sassas. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I waited for a while at the Night's Beech, and I was so distraught. — **wrong**

## 15

- Said: சம்பளம் இன்னும் வரல, rent கட்டணும், கொஞ்சம் டென்ஷனா இருக்கு.
- Written Tamil: சம்பளம் இன்னும் வரவில்லை, வாடகை கட்ட வேண்டும், கொஞ்சம் பதற்றமாக இருக்கிறது.
- English letters: சம்பளம் இன்னும் வரல, rent கட்டணும், கொஞ்சம் tension ஆ இருக்கு.
- Reference: My salary hasn't come yet and I have to pay the rent, I'm a bit tense.
- Firefox model, as spoken: The salary is yet to come, the rent is paid, and there is a bit of tension. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: The salary has not yet arrived, the rent has to be paid, and it's a little nervous. — **mostly right**
- Firefox model, English words in English letters: The salary is yet to come, the rent is paid, and there is some tension. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Salary is yet to come, Rent fee, A little nervous. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: The salary is not yet paid, the rent is paid, there's a bit of tension. — **wrong**

## 16

- Said: பாட்டி வீட்டுக்கு போயிருந்தோம், அவங்க செஞ்ச வடை சூப்பரா இருந்துச்சு.
- Written Tamil: பாட்டி வீட்டுக்குப் போயிருந்தோம், அவர் செய்த வடை மிக அருமையாக இருந்தது.
- English letters: பாட்டி வீட்டுக்கு போயிருந்தோம், அவங்க செஞ்ச வடை super ஆ இருந்துச்சு.
- Reference: We went to Grandma's house, the vadai she made was super.
- Firefox model, as spoken: We went to my grandmother's house and it was great. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: We went to Grandma's house, and the scar she made was so beautiful. — **wrong**
- Firefox model, English words in English letters: We went to my grandmother's house and it was super. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): We went to Grandma's house, Their snare was great. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: We went to Grandma's house, and her clothes looked great. — **wrong**

## 17

- Said: கோட்ல ஒரு bug இருந்துச்சு, அத fix பண்ண முழு நாளும் ஆயிடுச்சு.
- Written Tamil: நிரலில் ஒரு பிழை இருந்தது, அதைச் சரிசெய்ய முழு நாளும் ஆகிவிட்டது.
- English letters: code ல ஒரு bug இருந்துச்சு, அத fix பண்ண முழு நாளும் ஆயிடுச்சு.
- Reference: There was a bug in the code, fixing it took the whole day.
- Firefox model, as spoken: The coat had a bug, and it was a whole day to fix it. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: There was an error in the program and it was the whole day to fix it. — **mostly right**
- Firefox model, English words in English letters: The code had a bug, and it was a whole day to fix it. — **right**
- Firefox model, piece by piece (cut at , . ।): There was a bug in the coat, It's been a whole day to fix it. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: There was a bug in the code, and it took me all day to fix it. — **right**

## 18

- Said: இன்னைக்கு யார் கூடவும் பேசல, கொஞ்சம் lonely ஆ feel பண்ணேன்.
- Written Tamil: இன்று யாருடனும் பேசவில்லை, கொஞ்சம் தனிமையாக உணர்ந்தேன்.
- Reference: I didn't talk to anyone today, I felt a bit lonely.
- Firefox model, as spoken: I don't even talk to anyone today, I'm a little lonely. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: I didn't talk to anyone today, I felt a little lonely. — **right**
- Firefox model, English words in English letters: I don't even talk to anyone today, I'm a little lonely. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): No one is talking today, I felt a little lonely. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I don't talk to anyone today, and I feel a little lonely. — **mostly right**

## 19

- Said: பொண்டாட்டி கூட சின்ன சண்டை, அப்புறம் சமாதானம் ஆயிட்டோம்.
- Written Tamil: மனைவியுடன் சிறிய சண்டை, பிறகு சமாதானம் ஆகிவிட்டோம்.
- Reference: A small fight with my wife, then we made up.
- Firefox model, as spoken: Even the little fight, and then we were at peace. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: We had a small fight with our wife, and then we made peace. — **mostly right**
- Firefox model, English words in English letters: Even the little fight, and then we were at peace. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): Even a small fight, And then we were at peace. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: We fought even a little, and then we made peace. — **mostly right**

## 20

- Said: வெயில் தாங்க முடியல, மூணு தடவ குளிச்சேன்.
- Written Tamil: வெயில் தாங்க முடியவில்லை, மூன்று முறை குளித்தேன்.
- Reference: I couldn't bear the heat, I bathed three times.
- Firefox model, as spoken: I couldn't stand the sun, I took a shower. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: I couldn't stand the sun, I bathed three times. — **mostly right**
- Firefox model, English words in English letters: I couldn't stand the sun, I took a shower. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): Can't stand the sun, I took a shower three times. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: I couldn't stand the heat, so I took a shower. — **mostly right**

## 21

- Said: புது ஷூ வாங்கினேன், ஆனா கொஞ்சம் டைட்டா இருக்கு.
- Written Tamil: புதிய காலணி வாங்கினேன், ஆனால் கொஞ்சம் இறுக்கமாக இருக்கிறது.
- English letters: புது shoe வாங்கினேன், ஆனா கொஞ்சம் tight ஆ இருக்கு.
- Reference: I bought new shoes, but they're a bit tight.
- Firefox model, as spoken: I bought a new shoe, but I've got a little shoet. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I bought a new shoe, but it's a little tight. — **right**
- Firefox model, English words in English letters: I bought a new shoe, but it's a bit tight. — **right**
- Firefox model, piece by piece (cut at , . ।): I bought a new shoe, But it'd be a little titty. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I bought a new shoe, but I have a little tie. — **wrong**

## 22

- Said: டாக்டர் சுகர் கம்மி பண்ண சொன்னாரு, இனிமே ஸ்வீட் சாப்பிட கூடாது.
- Written Tamil: மருத்துவர் சர்க்கரையைக் குறைக்கச் சொன்னார், இனிமேல் இனிப்பு சாப்பிடக் கூடாது.
- English letters: doctor sugar கம்மி பண்ண சொன்னாரு, இனிமே sweet சாப்பிட கூடாது.
- Reference: The doctor told me to cut down on sugar, I shouldn't eat sweets anymore.
- Firefox model, as spoken: Dr. Sugar told me not to eat sweets anymore. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: The doctor told him to reduce the sugar and not to eat sweets anymore. — **mostly right**
- Firefox model, English words in English letters: The doctor told me to make sugar, and I don't want to eat sweet anymore. — **wrong**
- Firefox model, piece by piece (cut at , . ।): Dr. Sukar told me to do it, Don't eat sweets anymore. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: Dr. Sugar told me not to eat sweets anymore. — **wrong**

## 23

- Said: பையனுக்கு school ல annual day, அவன் டான்ஸ் ஆடினான், செம cute.
- Written Tamil: மகனுக்குப் பள்ளியில் ஆண்டு விழா, அவன் நடனம் ஆடினான், மிக அழகாக இருந்தது.
- English letters: பையனுக்கு school ல annual day, அவன் dance ஆடினான், செம cute.
- Reference: It was annual day at my son's school, he danced, it was really cute.
- Firefox model, as spoken: The boy had a school year, and he danced, and he was cute. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: His son had an annual school year, and he danced, and it was so beautiful. — **mostly right**
- Firefox model, English words in English letters: The boy had a school year, and he danced, and was cute. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The boy's school year, He danced, Very cute. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: On the boy's school anniversary, he danced, he was cute. — **mostly right**

## 24

- Said: ட்ராஃபிக்ல ஒரு மணி நேரம் மாட்டிக்கிட்டேன், செம கடுப்பு.
- Written Tamil: போக்குவரத்து நெரிசலில் ஒரு மணி நேரம் மாட்டிக்கொண்டேன், மிகவும் எரிச்சல்.
- English letters: traffic ல ஒரு மணி நேரம் மாட்டிக்கிட்டேன், செம கடுப்பு.
- Reference: I got stuck in traffic for an hour, I was really irritated.
- Firefox model, as spoken: I was stuck in traffic for an hour, it was very slutty. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I was stuck in a traffic jam for an hour, very irritating. — **right**
- Firefox model, English words in English letters: I spent an hour on traffic, and it was very scorning. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I was stuck in traffic for an hour, Sert stinging. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: I've been stuck in traffic for an hour, pretty rough. — **mostly right**

## 25

- Said: இன்டர்வியூ நல்லா பண்ணேன்னு நினைக்கிறேன், result அடுத்த வாரம் சொல்லுவாங்க.
- Written Tamil: நேர்காணலை நன்றாகச் செய்தேன் என்று நினைக்கிறேன், முடிவை அடுத்த வாரம் சொல்வார்கள்.
- English letters: interview நல்லா பண்ணேன்னு நினைக்கிறேன், result அடுத்த வாரம் சொல்லுவாங்க.
- Reference: I think I did the interview well, they'll tell me the result next week.
- Firefox model, as spoken: I think the interview is good, I'll tell you the result next week. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: I think I did a good job with the interview and the result will be announced next week. — **right**
- Firefox model, English words in English letters: I think the interview is good, I'll tell you the result next week. — **wrong**
- Firefox model, piece by piece (cut at , . ।): I think the interview is good, The result will be said next week. — **mostly right**
- NLLB-200 600M (larger, for comparison), as spoken: I think I did a good interview, and I'll tell you the results next week. — **wrong**

## 26

- Said: கோயிலுக்கு போயிட்டு வந்தேன், ரொம்ப கூட்டமா இருந்துச்சு.
- Written Tamil: கோவிலுக்குப் போய்விட்டு வந்தேன், மிகவும் கூட்டமாக இருந்தது.
- Reference: I went to the temple and came back, it was very crowded.
- Firefox model, as spoken: I went to the temple and it was very crowded. — **right**
- Firefox model, after rewriting by hand in written Tamil: I went to the temple and it was very crowded. — **right**
- Firefox model, English words in English letters: I went to the temple and it was very crowded. — **right**
- Firefox model, piece by piece (cut at , . ।): I went to the temple, It was very crowd. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: I went to the temple, it was too crowded. — **right**

## 27

- Said: லேப்டாப் charge இல்லாம off ஆயிடுச்சு, save பண்ணாத work எல்லாம் போச்சு.
- Written Tamil: மடிக்கணினி மின்னேற்றம் இல்லாமல் அணைந்துவிட்டது, சேமிக்காத வேலை எல்லாம் போய்விட்டது.
- English letters: laptop charge இல்லாம off ஆயிடுச்சு, save பண்ணாத work எல்லாம் போச்சு.
- Reference: My laptop ran out of charge and switched off, all the work I hadn't saved was lost.
- Firefox model, as spoken: The laptop is off without a charge, and the work that doesn't save is gone. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: The laptop has been turned off without charge, and the work that has not been saved has been all gone. — **mostly right**
- Firefox model, English words in English letters: The work is gone without a charger, and the work is gone. — **wrong**
- Firefox model, piece by piece (cut at , . ।): The laptop is off without charge, All the work that doesn't work to be saved. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: The laptop went off without charge, the work that didn't save was gone. — **mostly right**

## 28

- Said: ரெண்டு நாளா கால் வலிக்குது, நாளைக்கு டாக்டர பாக்கணும்.
- Written Tamil: இரண்டு நாட்களாகக் கால் வலிக்கிறது, நாளை மருத்துவரைப் பார்க்க வேண்டும்.
- English letters: ரெண்டு நாளா கால் வலிக்குது, நாளைக்கு doctor அ பாக்கணும்.
- Reference: My leg has been hurting for two days, I need to see the doctor tomorrow.
- Firefox model, as spoken: I'm in pain for two days and I'll see a doctor tomorrow. — **mostly right**
- Firefox model, after rewriting by hand in written Tamil: The leg is hurting for two days and you need to see a doctor tomorrow. — **mostly right**
- Firefox model, English words in English letters: I'm going to have a pain in my leg for two days, and I'll see the doctor tomorrow. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): The leg hurts for two days, I'll see the doctor tomorrow. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: My leg has been sore for two days and I need to see a doctor tomorrow. — **right**

## 29

- Said: காலைல டீ குடிச்சுட்டு பேப்பர் படிச்சேன். அப்புறம் கடைக்கு போய் காய்கறி வாங்கினேன்.
- Written Tamil: காலையில் தேநீர் குடித்துவிட்டு செய்தித்தாள் படித்தேன். பிறகு கடைக்குப் போய் காய்கறி வாங்கினேன்.
- English letters: காலைல tea குடிச்சுட்டு paper படிச்சேன். அப்புறம் கடைக்கு போய் காய்கறி வாங்கினேன்.
- Reference: In the morning I drank tea and read the paper. Then I went to the shop and bought vegetables.
- Firefox model, as spoken: I drank tea in the morning and read the paper. And then I went to the store and bought vegetables. — **right**
- Firefox model, after rewriting by hand in written Tamil: I drank tea in the morning and read the newspaper. Then I went to the store and bought vegetables. — **right**
- Firefox model, English words in English letters: I read the paper in the morning. And then I went to the store and bought vegetables. — **mostly right**
- Firefox model, piece by piece (cut at , . ।): I drank tea in the morning and read the paper. And then I went to the store and bought vegetables. — **right**
- NLLB-200 600M (larger, for comparison), as spoken: In the morning, I drank tea and read paper, and then I went to the store and bought vegetables. — **right**

## 30

- Said: இன்னைக்கு நாள் பரவாயில்ல. நாளைக்கு presentation இருக்கு, கொஞ்சம் பயமா இருக்கு.
- Written Tamil: இன்றைய நாள் பரவாயில்லை. நாளை ஒரு விளக்கக்காட்சி இருக்கிறது, கொஞ்சம் பயமாக இருக்கிறது.
- Reference: Today was okay. I have a presentation tomorrow, I'm a bit scared.
- Firefox model, as spoken: It's not going to be a good day. There's a presentation tomorrow, a little scary. — **wrong**
- Firefox model, after rewriting by hand in written Tamil: It's okay today. There's a presentation tomorrow, a little scary. — **mostly right**
- Firefox model, English words in English letters: It's not going to be a good day. There's a presentation tomorrow, a little scary. — **wrong**
- Firefox model, piece by piece (cut at , . ।): It's okay today. There will 'present tomorrow', A little scary. — **wrong**
- NLLB-200 600M (larger, for comparison), as spoken: It's all right today. There's a presentation tomorrow, and it's a little scary. — **mostly right**
