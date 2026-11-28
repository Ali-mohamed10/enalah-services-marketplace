import ComplaintsSuggestionsForm from "../Components/ComplaintsSuggestionsForm";
import SEO from "../Components/SEO/SEO";
import { pagesSeoConfig } from "../data/seoConfig";

const ComplaintsSuggestionsPage = () => {
  return (
    <div className="min-h-screen bg-linear-to-b from-blue-50 to-white">
      <SEO 
        title={pagesSeoConfig.complaintsSuggestions.title}
        description={pagesSeoConfig.complaintsSuggestions.description}
        keywords={pagesSeoConfig.complaintsSuggestions.keywords}
        canonicalUrl="/complaints-suggestions"
      />

      {/* Hero Section */}
      <div className="bg-linear-to-r from-primary to-accent-foreground py-16 px-4">
        <div className="max-w-4xl mx-auto text-center text-white animate-fade-down">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            الشكاوى والإقتراحات
          </h1>
          <p className="text-lg md:text-xl opacity-90">
            رأيك يهمنا، نسعى دائماً لتطوير منصتنا وتقديم أفضل خدمة لكم.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12 md:py-16 animate-fade-up">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Complaints Form */}
          <ComplaintsSuggestionsForm type="complaint" />

          {/* Suggestions Form */}
          <ComplaintsSuggestionsForm type="suggestion" />
        </div>
      </div>
    </div>
  );
};

export default ComplaintsSuggestionsPage;
