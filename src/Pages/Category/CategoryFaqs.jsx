import { memo } from "react";
import { QuestionList } from "../../Components/Common/QA";

/**
 * Lightweight category FAQ accordion for SEO content + UX.
 * Reuses the accessible QuestionList component.
 */
const CategoryFaqs = memo(({ faqs = [], title = "أسئلة شائعة حول خدمات القسم" }) => {
  if (!Array.isArray(faqs) || faqs.length === 0) return null;

  return (
    <section className="container mx-auto px-4 md:px-6 pb-16" aria-labelledby="category-faq-heading">
      <h2 id="category-faq-heading" className="text-xl md:text-2xl font-bold text-gray-900 mb-6 text-right">
        {title}
      </h2>
      <div className="max-w-3xl mr-auto ml-auto">
        <QuestionList items={faqs} defaultOpenIndex={0} />
      </div>
    </section>
  );
});

CategoryFaqs.displayName = "CategoryFaqs";
export default CategoryFaqs;

