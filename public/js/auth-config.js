/* Cartoon Studio Bangla — Gmail লগইন কনফিগ (Firebase)।
   Firebase config পাবলিক ব্যবহারের জন্য নিরাপদ — আসল সুরক্ষা
   Firestore Rules + Firebase Auth। কোনো সিক্রেট এখানে নেই। */
window.CS_CONFIG = {
  firebase: {
    apiKey: "AIzaSyD-6CR4S5fDAqrYKSo6Z3dg6lgRzy5Wloc",
    authDomain: "cartoon-studio-bangla.firebaseapp.com",
    projectId: "cartoon-studio-bangla",
    storageBucket: "cartoon-studio-bangla.firebasestorage.app",
    messagingSenderId: "310259014448",
    appId: "1:310259014448:web:faf14ef0297f383f16c6f5"
  },
  /* Firebase console থেকে পাওয়া Web OAuth client ID —
     অ্যাপের ভেতরে Gmail লগইনের জন্য লাগে। */
  webClientId: "310259014448-1ffivd83fndd3hsgf9sdnk7t7s55pti6.apps.googleusercontent.com",
  siteUrl: "https://cartoonstudiobangla.vercel.app"
};
