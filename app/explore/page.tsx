import AboutSection from "@/app/sections/about";
import HeroSection from "@/app/sections/hero";
import IslamicScholarsSection from "@/app/sections/scholars";
import ServicesSection from "@/app/sections/services";
import ExploreHero from "./sections/hero";

export const metadata = {
  title: "Home",
  description: "Discover the wisdom and eloquence of Imam Ali (AS) through Nahj al-Balaghah. Explore sermons, letters, and sayings with translations and commentary.",
  openGraph: {
    title: "Home | Nahj al-Balaghah",
    description: "Discover the wisdom and eloquence of Imam Ali (AS) through Nahj al-Balaghah. Explore sermons, letters, and sayings with translations and commentary.",
  },
};

export default function Home() {
  return (
    <div>
      <ExploreHero />
      <AboutSection /> 
      <ServicesSection />
      <IslamicScholarsSection />
    </div>
  );
}
