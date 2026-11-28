import SEO from "../../Components/SEO/SEO";
import CommunityFeed from "../../Components/Community/CommunityFeed";
import { pagesSeoConfig } from "../../data/seoConfig";

const EnalahCommunityPage = () => {
  return (
    <>
      <SEO 
        title={pagesSeoConfig.community.title}
        description={pagesSeoConfig.community.description}
        keywords={pagesSeoConfig.community.keywords}
        canonicalUrl="/community"
      />
      
      <CommunityFeed
        collectionName="communityPosts"
        allowFileUpload={false}
        placeholderText="ماذا يدور في ذهنك اليوم؟"
        pageTitle="مجتمع إنالة"
      />
    </>
  );
};

export default EnalahCommunityPage;
