import { lazy, Suspense } from 'react';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import SEO from '@/components/SEO';

const About = lazy(() => import('@/components/About'));
const JourneyRoadmap = lazy(() => import('@/components/JourneyRoadmap'));
const FounderLetter = lazy(() => import('@/components/FounderLetter'));
const ImpactStats = lazy(() => import('@/components/ImpactStats'));
const Programs = lazy(() => import('@/components/Programs'));
const WallOfHope = lazy(() => import('@/components/WallOfHope'));
const LatestStories = lazy(() => import('@/components/LatestStories'));
const GrandFinale = lazy(() => import('@/components/GrandFinale'));

const Index = () => {
  return (
    <main className="w-full relative">
      <SEO
        title="Patel Foundation USA | Empowering Global Communities"
        description="A US-based 501(c)(3) non-profit dedicated to transforming lives in India. Help us provide education, nutrition, and healthcare to rural children through sustainable development."
        keywords="USA Charity, 501c3 NGO, Donate to India, Patel Foundation, Rural Education, Child Nutrition India, Give to India from USA"
      />
      <Navbar />
      <Hero />
      <Suspense fallback={<div className="min-h-[200px]" />}>
        <About />
        <JourneyRoadmap />
        <FounderLetter />
        <WallOfHope />
        <ImpactStats />
        <Programs />
        <LatestStories />
        <GrandFinale />
      </Suspense>
    </main>
  );
};

export default Index;

