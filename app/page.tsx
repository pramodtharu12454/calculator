import Calculator from '../components/Calculator';

export default function Home() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Pramod Calculator',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    description: 'A free online calculator for everyday arithmetic and scientific calculations.',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };

  return (
    <main className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <h1 className="sr-only">Free Online Calculator</h1>
      <Calculator />
    </main>
  );
}
