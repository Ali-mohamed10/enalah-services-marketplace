import { Delete, Stop } from "@mui/icons-material";

const VoiceRecorderUI = ({ recordingTime, onStop, onCancel }) => {
  return (
    <div
      className="flex items-center justify-between w-full bg-red-50 px-4 py-2 rounded-full border border-red-100 animate-fade-up"
    >
      <div className="flex items-center gap-3">
        <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
        <span className="text-red-600 font-mono font-bold text-lg">
          {recordingTime}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onCancel}
          className="p-2 text-gray-500 hover:text-red-500 hover:bg-red-100 rounded-full transition-colors"
          title="إلغاء"
        >
          <Delete />
        </button>

        <button
          onClick={onStop}
          className="p-2 bg-red-500 text-white hover:bg-red-600 rounded-full shadow-md transition-transform transform hover:scale-105"
          title="إرسال"
        >
          <Stop />
        </button>
      </div>
    </div>
  );
};

export default VoiceRecorderUI;
