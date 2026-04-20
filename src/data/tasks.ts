export interface Task {
  id: string;
  title: string;
  description: string;
  instructions: string;
  rewardAmount: number;
  category: 'Survey' | 'Testing' | 'Social' | 'Video';
  duration: string;
  rating: number;
  totalRatings: number;
  url?: string;
}

export const MOCK_TASKS: Task[] = [
  {
    id: 't1',
    title: 'Subscribe to Our Channel',
    description: 'Help us grow by subscribing to our official YouTube channel.',
    instructions: '1. Click the link to open YouTube. 2. Hit Subscribe. 3. Enter your YouTube username for verification.',
    rewardAmount: 50,
    category: 'Social',
    duration: '1 min',
    rating: 4.8,
    totalRatings: 1200,
    url: 'https://youtube.com'
  },
  {
    id: 't2',
    title: 'Short Survey on Food Habits',
    description: 'Share your opinions about local street food and earn rewards.',
    instructions: '1. Visit the survey link. 2. Answer all 5 questions. 3. Enter the "Completion Code" shown at the end.',
    rewardAmount: 100,
    category: 'Survey',
    duration: '3 mins',
    rating: 4.5,
    totalRatings: 850,
    url: 'https://google.com/forms'
  },
  {
    id: 't3',
    title: 'App Experience Feedback',
    description: 'Test our beta app and provide valuable feedback on the UI.',
    instructions: '1. Browse the app for 2 minutes. 2. Enter a short feedback summary (min 10 words).',
    rewardAmount: 200,
    category: 'Testing',
    duration: '5 mins',
    rating: 4.2,
    totalRatings: 430,
    url: 'https://example.com/beta'
  },
  {
    id: 't4',
    title: 'Watch Educational Video',
    description: 'Learn about financial literacy while earning points.',
    instructions: '1. Watch the video completely. 2. Enter the secret word mentioned at the 1:30 mark.',
    rewardAmount: 75,
    category: 'Video',
    duration: '2 mins',
    rating: 4.9,
    totalRatings: 2100,
    url: 'https://vimeo.com'
  },
  {
    id: 't5',
    title: 'Join Our Community',
    description: 'Connect with other earners in our official Telegram group.',
    instructions: '1. Join the Telegram channel. 2. Send "Earnify" in the chat. 3. Enter your Telegram ID.',
    rewardAmount: 40,
    category: 'Social',
    duration: '1 min',
    rating: 4.7,
    totalRatings: 950,
    url: 'https://t.me/earnify'
  },
  {
    id: 't6',
    title: 'Product Testing: New Wallet',
    description: 'Verify the animations in our new crypto wallet module.',
    instructions: '1. Open the wallet demo. 2. Click "Transfer" three times. 3. Describe the animation color.',
    rewardAmount: 150,
    category: 'Testing',
    duration: '4 mins',
    rating: 4.3,
    totalRatings: 280,
    url: 'https://example.com/wallet-test'
  }
];
