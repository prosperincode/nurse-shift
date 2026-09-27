import { Redirect } from 'expo-router';

import { useOnboarded } from '@/store/shift-store';

export default function Index() {
  const onboarded = useOnboarded();
  return <Redirect href={onboarded ? '/home' : '/welcome'} />;
}
