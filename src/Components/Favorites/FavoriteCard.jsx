import ServiceCard from "../../Pages/Category/ServiceCard";
import { Favorite } from "@mui/icons-material";

const FavoriteCard = ({ service, ownerData, onRemove }) => {
  return (
    <ServiceCard
      service={service}
      ownerData={ownerData}
      isFavoriteCard={true}
      showFavoriteActions={true}
    >
      <button
        onClick={onRemove}
        className="w-full bg-red-50 text-red-600 font-medium py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-red-100 transition-colors mt-2 text-sm"
      >
        <Favorite fontSize="small" />
        <span>إزالة من المفضلة</span>
      </button>
    </ServiceCard>
  );
};

export default FavoriteCard;
