import { useState } from 'react';
import EnterScreen from './components/EnterScreen';
import GameWorld from './components/GameWorld';

export default function App() {
  const [profile, setProfile] = useState(null);

  return profile
    ? <GameWorld profile={profile} />
    : <EnterScreen onEnter={setProfile} />;
}
