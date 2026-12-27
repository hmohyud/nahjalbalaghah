import HeroSection from "./sections/hero";
import AboutSection from "./sections/about";
import SayingOfTheDay from "./sections/saying-of-the-day";
import { HomeEditionProvider } from "./sections/home-edition";
import MainCardsSection from "./sections/main-cards";
import FeaturedManuscriptsSection from "./sections/manuscripts";

export const metadata = {
  title: "Nahj al-Balaghah | The Way of Eloquence",
  description: "A scholarly digital archive of Nahj al-Balaghah: the sermons, letters, and sayings of Imam Ali ibn Abi Talib. Explore centuries of wisdom through authenticated manuscripts and translations.",
  openGraph: {
    title: "Nahj al-Balaghah | The Way of Eloquence",
    description: "A scholarly digital archive of Nahj al-Balaghah: the sermons, letters, and sayings of Imam Ali ibn Abi Talib.",
  }
};

export default function Page() {
  return (
    // The chosen edition is shared by the hero's cards and the saying for today
    <HomeEditionProvider>
      <HeroSection />
      <SayingOfTheDay />
      <AboutSection />
      {/* <MainCardsSection /> */}
      {/* <FeaturedManuscriptsSection /> */}
    </HomeEditionProvider>
  );
}
