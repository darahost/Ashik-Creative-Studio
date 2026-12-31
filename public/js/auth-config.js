/* Cartoon Studio Bangla — Gmail লগইন কনফিগ (Firebase)।
   Firebase config পাবলিক ব্যবহারের জন্য নিরাপদ — আসল সুরক্ষা
   Firestore Rules + Firebase Auth। কোনো সিক্রেট এখানে নেই। */
window.CS_CONFIG = {
  firebase: {
    apiKey: "AIzaSyC23LEAQUG0Erv2afo9dhzE49OLRhi13x8",
    authDomain: "cartoon-studio-bd.firebaseapp.com",
    projectId: "cartoon-studio-bd",
    storageBucket: "cartoon-studio-bd.firebasestorage.app",
    messagingSenderId: "97140037289",
    appId: "1:97140037289:web:4a0ecec477886cda55bbb8"
  },
  /* Firebase console থেকে পাওয়া Web OAuth client ID —
     অ্যাপের ভেতরে Gmail লগইনের জন্য লাগে। */
  webClientId: "310259014448-1ffivd83fndd3hsgf9sdnk7t7s55pti6.apps.googleusercontent.com",
  siteUrl: "https://cartoonstudiobangla.vercel.app"
};
