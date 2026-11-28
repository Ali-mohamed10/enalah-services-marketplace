import SEO from "../../Components/SEO/SEO";
import CommunityFeed from "../../Components/Community/CommunityFeed";
import { pagesSeoConfig } from "../../data/seoConfig";

const MissingServicesPage = () => {
  return (
    <>
      <SEO 
        title={pagesSeoConfig.missingServices.title}
        description={pagesSeoConfig.missingServices.description}
        keywords={pagesSeoConfig.missingServices.keywords}
        canonicalUrl="/missing-services"
      />
      
      <CommunityFeed
        collectionName="missingServices"
        allowFileUpload={true}
        placeholderText="اكتب تفاصيل الخدمة المطلوبة، الشروط أو المخرجات المتوقعة، والمدة المقترحة..."
        pageTitle="طلب خدمة غير متوفرة"
      />
    </>
  );
};

export default MissingServicesPage;
