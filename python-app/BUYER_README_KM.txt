Khmer Animator AI Studio — សេចក្តីណែនាំសម្រាប់អ្នកប្រើប្រាស់
================================================================

1. Windows SmartScreen ("Windows protected your PC")
   - ប្រសិនបើកម្មវិធីមិនទាន់មាន EV/OV Code Signing Certificate វានឹងលោតផ្ទាំងខៀវ SmartScreen ពេលបើកដំបូង។
   - ចុច "More info" -> ចុច "Run anyway" ដើម្បីបើកកម្មវិធីជាធម្មតា។

2. ការចូលប្រើដោយ License
   - ពេលបើកដំបូង ចុច "Copy Machine ID" ផ្ញើទៅ Admin។
   - ទទួលឈ្មោះ (Licensed Name) និង License Key ពី Admin រួច Paste ចូល -> ចុច "Activate & Login"។

3. តម្រូវការម៉ាស៊ីន (Setup Health Check)
   - Microsoft Edge WebView2 Runtime (មានស្រាប់លើ Windows 10/11 ភាគច្រើន)
   - Node.js 22+ (ចាំបាច់សម្រាប់ Backend ក្នុងម៉ាស៊ីន)
   - FFmpeg & Python + edge-tts (សម្រាប់ Edge TTS និងបំប្លែងសម្លេង)
   - ចុចប៊ូតុង "ពិនិត្យប្រព័ន្ធ (Setup)" ក្នុងផ្ទាំងសម្លេង AI ដើម្បីពិនិត្យភ្លាម។

4. ទិន្នន័យ និងការ Update
   - License, Brand Presets, API Keys, និង TTS Cache ទាំងអស់ត្រូវបានរក្សាទុកក្នុង:
     %LOCALAPPDATA%\KhmerAnimatorStudio\
   - ពេល Update ទៅកំណែថ្មី ទិន្នន័យ និង License របស់អ្នកមិនបាត់បង់ឡើយ។
   - API Keys & HF Token ត្រូវបានអ៊ិនគ្រីប (AES-256-GCM) មុនរក្សាទុកក្នុងមូលដ្ឋានទិន្នន័យ។
