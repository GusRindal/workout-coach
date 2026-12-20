import { Redirect } from 'expo-router';

// Charts moved into Progress. This file stays so old links still work; the tab is hidden.
export default function ChartsRedirect() {
  return <Redirect href="/progress" />;
}
