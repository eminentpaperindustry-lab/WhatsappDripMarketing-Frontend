import React, { useEffect, useState, useRef, useCallback } from "react";
import API from "../utils/api";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

// ==============================================================================
// 1. UTILITY ICONS & GLOBAL COMPONENTS
// ==============================================================================

// --- Icons (from your code) ---
const TrashIcon = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>;
const PlayIcon = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M5 3l14 9-14 9V3z"/></svg>;
const PlusIcon = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>;
const LoaderIcon = (props) => <svg {...props} className="animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>;
const CloseIcon = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const SuccessIcon = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const ErrorIcon = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>;

// --- Toast/Alert Component (Improved UX) ---
const Toast = ({ message, type, onClose }) => {
    const bg = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    const Icon = type === 'success' ? SuccessIcon : ErrorIcon;

    useEffect(() => {
        const timer = setTimeout(onClose, 5000);
        return () => clearTimeout(timer);
    }, [onClose]);

    if (!message) return null;

    return (
        <div className={`fixed bottom-5 right-5 ${bg} text-white p-4 rounded-lg shadow-xl flex items-center gap-3 transition-opacity duration-300 z-[60]`}>
            <Icon className="w-6 h-6" />
            <span className="font-medium">{message}</span>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white hover:bg-opacity-20 transition-colors">
                <CloseIcon className="w-4 h-4" />
            </button>
        </div>
    );
};

// --- Modal Component (For Campaign & Step Deletion) ---
const Modal = ({ title, message, isOpen, onClose, onConfirm, isConfirming }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center z-50 transition-opacity duration-300">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md transform transition-all duration-300 scale-100 opacity-100">
                <h3 className="text-xl font-bold text-red-700 mb-3 border-b pb-2">{title}</h3>
                <p className="text-gray-600 mb-6">{message}</p>
                <div className="flex justify-end space-x-3">
                    <button 
                        onClick={onClose} 
                        className="bg-gray-200 hover:bg-gray-300 px-4 py-2 rounded-lg text-gray-700 font-medium transition-colors"
                        disabled={isConfirming}
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={onConfirm} 
                        disabled={isConfirming}
                        className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-white font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
                    >
                        {isConfirming && <LoaderIcon className="w-5 h-5" />}
                        {isConfirming ? "Deleting..." : "Confirm Delete"}
                    </button>
                </div>
            </div>
        </div>
    );
};

// --- Skeleton Loader Component ---
const SkeletonLoader = ({ count = 3 }) => (
    <div className="space-y-3">
        {[...Array(count)].map((_, i) => (
            <div key={i} className="p-4 rounded-lg bg-gray-100 animate-pulse border border-gray-200">
                <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-300 rounded w-1/2"></div>
            </div>
        ))}
    </div>
);

// --- Campaign ID Display Component (with Copy to Clipboard) ---
const CampaignIdDisplay = ({ id }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(id);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-gray-500 font-mono bg-gray-100 px-2 py-0.5 rounded border border-gray-200 select-all">
                ID: {id}
            </span>
            <button
                onClick={handleCopy}
                className={`p-1 rounded transition-colors text-xs font-medium flex items-center gap-1 ${copied ? 'bg-green-500 text-white hover:bg-green-600' : 'bg-blue-100 text-blue-600 hover:bg-blue-200'}`}
            >
                {copied ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                )}
                {copied ? 'Copied!' : 'Copy'}
            </button>
        </div>
    );
};

// ==============================================================================
// 2. MAIN CAMPAIGNS COMPONENT
// ==============================================================================

export default function Campaigns() {
    // --- State Management ---
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false); // Global delete state
    const [isAddingStep, setIsAddingStep] = useState(false);
    const [isTestRunning, setIsTestRunning] = useState(false);
    
    // --- Toast/Modal State ---
    const [toast, setToast] = useState({ message: '', type: '' });
    const [campaignModal, setCampaignModal] = useState({ isOpen: false, campaignId: null });
    const [stepModal, setStepModal] = useState({ isOpen: false, stepId: null });

    const [campaigns, setCampaigns] = useState([]);
    const [selectedCampaign, setSelectedCampaign] = useState(null);
    const [steps, setSteps] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [newName, setNewName] = useState("");
    const [stepForm, setStepForm] = useState({
        sequence: 1,
        delayDays: 0,
        type: "text",
        text: "",
        templateId: "",
        mediaUrl: ""
    });
    const fileRef = useRef(null);
    const [uploading, setUploading] = useState(false);

    // --- Utility Function to show Toast ---
    const showToast = useCallback((message, type = 'success') => {
        setToast({ message, type });
        // Auto-hide is handled by the Toast component's useEffect
    }, []);

    // --- Data Loading Functions ---

    const loadCampaigns = async () => {
        setIsLoading(true);
        try {
            const res = await API.get("/campaigns");
            setCampaigns(res.data || []);
        } catch (err) {
            console.error("Failed to load campaigns:", err);
            showToast(err.response?.data?.error || "Failed to load campaigns.", 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const loadSteps = async (campaignId) => {
        if (!campaignId) {
            setSteps([]);
            return;
        }
        try {
            const res = await API.get(`/campaigns/${campaignId}/steps`);
            const loadedSteps = res.data || [];
            setSteps(loadedSteps);
            // Calculate next sequence for the form
            const nextSequence = (loadedSteps.length > 0 ? Math.max(...loadedSteps.map(s => s.sequence)) : 0) + 1;
            setStepForm(s => ({ ...s, sequence: nextSequence }));
        } catch (err) {
            console.error("Failed to load steps:", err);
            showToast(err.response?.data?.error || "Failed to load steps.", 'error');
        }
    };






    const loadTemplates = async () => { 
    try { 
      const PHONE_ID = import.meta.env.PHONE_ID||"1502633441171423";
      const TOKEN = import.meta.env.META_WA_TOKEN||"EAAcLV3bwZBZCMBPe2uYxqgVFZCZBx9EzrZAQz8u9EjvkC71lruMkVP32ilTiMeENDGNyyqQqzJfhf69EwFoMJhQ18Fe9JO3ZBj26YRNZCSh2FDcovrJuhZB3XtPRkjWQtFKeNrr9YAWZCSEzlRBZBSq2lCeZC2ZAEvKZAifGafEaUahZAnYNHEVpkGpghLIYRKj4AEIWxIzAZDZD";
      const GRAPH_VERSION = import.meta.env.META_WA_GRAPH_VERSION || 'v17.0'

        if (PHONE_ID === "YOUR_PHONE_ID" || TOKEN === "YOUR_META_WA_TOKEN") { 
            console.warn("Warning: Using placeholder WhatsApp API credentials. Templates won't load."); 
            return; 
        } 

        const resp = await fetch( 
            `https://graph.facebook.com/${GRAPH_VERSION}/${PHONE_ID}/message_templates?access_token=${TOKEN}` 
        ); 
        const data = await resp.json(); 
        
        if (!resp.ok) { 
            console.error("Error fetching templates:", data); 
            throw new Error(data.error?.message || "Error fetching templates"); 
        } 
        
        // 🚀 नया बदलाव: API से आए सभी templates को यहाँ प्रिंट करें
        console.log("--- 1. API Se Aaya Hua SAARA DATA ---");
        console.log("Total templates received:", (data.data || []).length);
        console.log("Raw Template Data:", data.data);

        // ---------------------------------------------------------------- //

        // 2. Filtration: Purana filter jo Approved Templates ko chunta tha.
        const allTemplates = (data.data || []); 
        const approved = allTemplates.filter(t => t.status === "APPROVED"); 
        
        // 🚀 नया बदलाव: Filter lagne ke baad kya bacha, use print karein
        console.log("--- 2. Filter Lagne Ke Baad (t.status === 'APPROVED') ---");
        console.log("Approved templates found:", approved.length);
        console.log("Filtered Approved Data:", approved);
        
        // ---------------------------------------------------------------- //

        // Mapping aur setTemplates jaisa tha, waisa hi rakhte hain taaki aap purana behavior dekh saken
        const arr = approved.map((tpl) => ({ 
            id: `${tpl.name}::${tpl.language}`, 
            name: tpl.name, 
            language: tpl.language, 
            components: tpl.components 
        })); 

        setTemplates(arr); 

    } catch (err) { 
        console.error("Error loading templates:", err); 
    } 
};






    useEffect(() => {
        loadCampaigns();
        loadTemplates();
    }, []);

    // --- Campaign Actions ---

    const createCampaign = async () => {
        if (!newName.trim()) return showToast("Campaign name required", 'error');
        setIsCreating(true);
        try {
            const res = await API.post("/campaigns", { name: newName.trim() });
            setCampaigns((p) => [res.data, ...p]);
            setNewName("");
            showToast("Campaign created successfully!");
        } catch (err) {
            console.error("Create campaign failed:", err);
            showToast(err.response?.data?.error || "Create campaign failed", 'error');
        } finally {
            setIsCreating(false);
        }
    };

    const selectCampaign = async (c) => {
        setSelectedCampaign(c);
        await loadSteps(c._id || c.id);
    };

    // Modal Trigger for Campaign Delete
    const openCampaignDeleteModal = (campaignId) => {
        setCampaignModal({ isOpen: true, campaignId: campaignId });
    };

    // Modal Confirmation Action for Campaign Delete
    const deleteCampaign = async () => {
        const campaignId = campaignModal.campaignId;
        if (!campaignId) return;

        setIsDeleting(true);
        
        try {
            await API.delete(`/campaigns/${campaignId}`);
            
            setCampaigns(prev => prev.filter(c => c._id !== campaignId));
            if (selectedCampaign?._id === campaignId) {
                setSelectedCampaign(null);
                setSteps([]);
            }
            showToast("Campaign deleted successfully!");
        } catch (err) {
            console.error("Delete campaign failed:", err);
            showToast(err.response?.data?.error || "Delete campaign failed", 'error');
        } finally {
            setIsDeleting(false);
            setCampaignModal({ isOpen: false, campaignId: null });
        }
    }

    // --- Step Actions ---

    const handleUploadFile = async () => {
        const f = fileRef.current?.files?.[0];
        if (!f) return showToast("Choose a file first", 'error');
        setUploading(true);
        try {
            const fd = new FormData();
            fd.append("file", f);
            const res = await API.post("/media/upload", fd, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            const url = res.data.url || res.data.secure_url || res.data.path || res.data;
            if (!url) throw new Error("No URL returned from upload");
            setStepForm((s) => ({ ...s, mediaUrl: url }));
            showToast("Upload successful");
        } catch (err) {
            console.error("Upload failed:", err);
            showToast(err.response?.data?.error || "Upload failed", 'error');
        } finally {
            setUploading(false);
        }
    };
    
    const addStep = async () => {
        if (!selectedCampaign) return showToast("Select a campaign first", 'error');
        
        const payload = {
            sequence: Number(stepForm.sequence),
            delayDays: Number(stepForm.delayDays || 0),
            type: stepForm.type
        };

        if (stepForm.type === "text") {
            if (!stepForm.text?.trim()) return showToast("Enter message text", 'error');
            payload.body = stepForm.text.trim();
        } else if (stepForm.type === "media") {
            if (!stepForm.mediaUrl?.trim()) return showToast("Provide media URL", 'error');
            if (!/^https?:\/\/.+/i.test(stepForm.mediaUrl)) return showToast("mediaUrl must be a valid URL", 'error');
            payload.mediaUrl = stepForm.mediaUrl.trim();
        } else if (stepForm.type === "template") {
            if (!stepForm.templateId) return showToast("Select a template", 'error');
            const [templateName, language] = stepForm.templateId.split("::");
            payload.templateName = templateName;
            payload.language = language;
        }

        setIsAddingStep(true);
        try {
            await API.post(`/campaigns/${selectedCampaign._id}/steps`, payload);
            await loadSteps(selectedCampaign._id);
            showToast("Step added successfully!");
        } catch (err) {
            console.error("Add step failed:", err);
            showToast(err.response?.data?.error || "Add step failed", 'error');
        } finally {
            setIsAddingStep(false);
        }
    };

    // Modal Trigger for Step Delete
    const openStepDeleteModal = (stepId) => {
        setStepModal({ isOpen: true, stepId: stepId });
    };

    // Modal Confirmation Action for Step Delete
    const deleteStep = async () => {
        const stepId = stepModal.stepId;
        if (!selectedCampaign || !stepId) return;
        
        setIsDeleting(true); 
        try {
            await API.delete(`/campaigns/${selectedCampaign._id}/steps/${stepId}`);
            await loadSteps(selectedCampaign._id);
            showToast("Step deleted successfully!");
        } catch (err) {
            console.error("Delete step failed:", err);
            showToast(err.response?.data?.error || "Delete failed", 'error');
        } finally {
            setIsDeleting(false);
            setStepModal({ isOpen: false, stepId: null });
        }
    };

    const resetStepForm = () => setStepForm({
        sequence: steps.length + 1,
        delayDays: 0,
        type: "text",
        text: "",
        templateId: "",
        mediaUrl: ""
    });

    // --- Trigger Action (FIXED) ---

    const triggerTest = async () => {
        if (!selectedCampaign) return showToast("Select a campaign", 'error');
        
        // Removed window.confirm and number prompt
        setIsTestRunning(true);
        try {
            // Kept the original API call logic
            await API.post(`/campaigns/${selectedCampaign._id}/trigger?test=true`);
            showToast("Triggered test sends. Check logs for status.");
        } catch (err) {
            console.error("Trigger failed:", err);
            showToast(err.response?.data?.error || "Trigger failed", 'error');
        } finally {
            setIsTestRunning(false);
        }
    };

    // ==============================================================================
    // 3. UI RENDERING
    // ==============================================================================

    const selectedTemplate = templates.find(t => t.id === stepForm.templateId);

    return (
        <div className="flex bg-gray-50 min-h-screen">
            <Sidebar />
            <div className="flex-1 flex flex-col">
                <Navbar />
                <main className="p-8 flex-1">
                    <h2 className="text-3xl font-bold text-gray-800 mb-6 border-b pb-2">
                        🚀 WhatsApp Campaigns
                    </h2>

                    {/* Campaign Creation */}
                    <div className="mb-8 p-4 bg-white rounded-xl shadow-md border border-blue-100">
                        <h3 className="font-semibold text-lg mb-3 text-blue-700">Create New Campaign</h3>
                        <div className="flex gap-3">
                            <input
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && createCampaign()}
                                placeholder="Enter campaign name (e.g., Onboarding Flow)"
                                className="border border-gray-300 p-2.5 rounded-lg flex-1 focus:ring-blue-500 focus:border-blue-500"
                                disabled={isCreating}
                            />
                            <button 
                                onClick={createCampaign} 
                                disabled={isCreating || !newName.trim()}
                                className="bg-blue-600 hover:bg-blue-700 transition-colors px-6 py-2.5 text-white rounded-lg font-medium flex items-center gap-1 disabled:opacity-50"
                            >
                                {isCreating ? <LoaderIcon className="w-5 h-5" /> : <PlusIcon className="w-5 h-5" />} 
                                {isCreating ? "Creating..." : "Create"}
                            </button>
                            <button 
                                onClick={loadCampaigns} 
                                className="bg-gray-200 hover:bg-gray-300 px-4 py-2.5 rounded-lg text-gray-700 transition-colors disabled:opacity-50"
                                disabled={isLoading || isCreating}
                            >
                                {isLoading ? <LoaderIcon className="w-5 h-5" /> : "Refresh"}
                            </button>
                        </div>
                    </div>

                    {/* Campaign List and Details */}
                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Campaign List */}
                        <div className="md:col-span-1">
                            <h3 className="font-bold text-xl mb-3 text-gray-700">All Campaigns ({campaigns.length})</h3>
                            <div className="space-y-3 bg-white p-4 rounded-xl shadow-lg h-[600px] overflow-y-auto">
                                {/* SKELETON LOADER */}
                                {isLoading ? (
                                    <SkeletonLoader count={5} />
                                ) : (
                                    campaigns.map((c) => (
                                        <div
                                            key={c._id}
                                            className={`p-4 rounded-lg border cursor-pointer transition-all flex justify-between items-center ${selectedCampaign && selectedCampaign._id === c._id
                                                ? "bg-blue-50 border-blue-500 ring-2 ring-blue-200"
                                                : "bg-gray-50 hover:bg-gray-100 border-gray-200"
                                            }`}
                                        >
                                            <div onClick={() => selectCampaign(c)} className="flex-1 mr-2">
                                                <div className="font-semibold text-gray-800">{c.name}</div>
                                                <div className="text-xs text-gray-500">ID: {c._id.substring(0, 12)}...</div>
                                            </div>
                                            {/* UPDATED DELETE BUTTON to use Modal */}
                                            <button 
                                                onClick={() => openCampaignDeleteModal(c._id)}
                                                className="p-1 text-red-500 hover:text-red-700 rounded-full transition-colors disabled:opacity-50"
                                                disabled={isDeleting || isCreating}
                                            >
                                                <TrashIcon className="w-5 h-5" />
                                            </button>
                                        </div>
                                    ))
                                )}
                                {campaigns.length === 0 && !isLoading && <div className="text-gray-500 p-2 text-center">No campaigns found. Create one above!</div>}
                            </div>
                        </div>

                        {/* Step Management */}
                        <div className="md:col-span-2">
                            {!selectedCampaign ? (
                                <div className="p-10 bg-white rounded-xl shadow-lg text-center text-gray-500 border-2 border-dashed border-gray-300">
                                    ⏳ Select a campaign from the left to view and manage its steps.
                                </div>
                            ) : (
                                <div className="bg-white rounded-xl shadow-lg p-6">
                                    
                                    {/* Campaign Header and Actions */}
                                    <div className="flex justify-between items-center pb-4 mb-4 border-b border-gray-200">
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-800">{selectedCampaign.name}</h3>
                                            <CampaignIdDisplay id={selectedCampaign._id} />
                                            <div className="text-sm text-gray-500">Manage steps for this campaign.</div>
                                        </div>
                                        {/* UPDATED RUN TEST BUTTON with Loading - FIXED LOGIC */}
                                        <button 
                                            onClick={triggerTest} 
                                            disabled={isTestRunning || steps.length === 0}
                                            className="bg-yellow-500 hover:bg-yellow-600 transition-colors text-white px-4 py-2 rounded-lg font-medium flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {isTestRunning ? <LoaderIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5" />}
                                            {isTestRunning ? "Running Test..." : "Run Test"}
                                        </button>
                                    </div>

                                    {/* Add Step Form (RE-ADDED ALL FIELDS) */}
                                    <div className="border border-green-200 bg-green-50 p-4 rounded-xl mb-6">
                                        <h4 className="font-semibold text-green-700 mb-4">Add New Step</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            {/* Step/Delay Controls */}
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Sequence No.</label>
                                                    <input 
                                                        type="number" 
                                                        min="1" 
                                                        value={stepForm.sequence} 
                                                        onChange={(e) => setStepForm(s => ({ ...s, sequence: Number(e.target.value) }))}
                                                        className="mt-1 block w-full border border-gray-300 p-2 rounded-lg"
                                                        disabled={isAddingStep}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Delay (Days) <span className="text-xs text-gray-500">(0 for immediate)</span></label>
                                                    <input 
                                                        type="number" 
                                                        min="0" 
                                                        value={stepForm.delayDays} 
                                                        onChange={(e) => setStepForm(s => ({ ...s, delayDays: Number(e.target.value) }))}
                                                        className="mt-1 block w-full border border-gray-300 p-2 rounded-lg"
                                                        disabled={isAddingStep}
                                                    />
                                                </div>
                                            </div>

                                            {/* Type Selection */}
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Message Type</label>
                                                    <select
                                                        value={stepForm.type}
                                                        onChange={(e) => setStepForm(s => ({ ...s, type: e.target.value, text: "", mediaUrl: "", templateId: "" }))}
                                                        className="mt-1 block w-full border border-gray-300 p-2.5 rounded-lg bg-white"
                                                        disabled={isAddingStep}
                                                    >
                                                        <option value="text">Text Message</option>
                                                        <option value="media">Media Message (Image/Video/Doc)</option>
                                                        <option value="template">Template Message</option>
                                                    </select>
                                                </div>
                                                {stepForm.type === 'template' && (
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700">Select Template</label>
                                                        <select
                                                            value={stepForm.templateId}
                                                            onChange={(e) => setStepForm(s => ({ ...s, templateId: e.target.value }))}
                                                            className="mt-1 block w-full border border-gray-300 p-2.5 rounded-lg bg-white"
                                                            disabled={isAddingStep || templates.length === 0}
                                                        >
                                                            <option value="">-- Select a Template --</option>
                                                            {templates.map(t => (
                                                                <option key={t.id} value={t.id}>{t.name} ({t.language})</option>
                                                            ))}
                                                        </select>
                                                        {templates.length === 0 && <p className="text-xs text-red-500 mt-1">No APPROVED templates found.</p>}
                                                        {/* Optional: Show template structure hints here if needed */}
                                                        {selectedTemplate && <p className="text-xs text-gray-500 mt-1">Components: {selectedTemplate.components.map(c => c.type).join(', ')}</p>}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Content Input Fields */}
                                        {stepForm.type === 'text' && (
                                            <div className="mt-4">
                                                <label className="block text-sm font-medium text-gray-700">Message Body</label>
                                                <textarea 
                                                    value={stepForm.text} 
                                                    onChange={(e) => setStepForm(s => ({ ...s, text: e.target.value }))}
                                                    rows="3"
                                                    placeholder="Enter your message text here..."
                                                    className="mt-1 block w-full border border-gray-300 p-2 rounded-lg"
                                                    disabled={isAddingStep}
                                                />
                                            </div>
                                        )}

                                        {stepForm.type === 'media' && (
                                            <div className="mt-4 space-y-3">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700">Media URL</label>
                                                    <input 
                                                        type="url"
                                                        value={stepForm.mediaUrl}
                                                        onChange={(e) => setStepForm(s => ({ ...s, mediaUrl: e.target.value }))}
                                                        placeholder="Paste direct URL of Image/Video/Document"
                                                        className="mt-1 block w-full border border-gray-300 p-2 rounded-lg"
                                                        disabled={isAddingStep || uploading}
                                                    />
                                                </div>
                                                
                                                <div className="flex items-center gap-3">
                                                    <input type="file" ref={fileRef} className="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" />
                                                    <button 
                                                        onClick={handleUploadFile} 
                                                        disabled={uploading || isAddingStep}
                                                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-1 disabled:opacity-50"
                                                    >
                                                        {uploading ? <LoaderIcon className="w-4 h-4" /> : 'Upload & Get URL'}
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Action Buttons */}
                                        <div className="mt-6 flex justify-end gap-3 border-t pt-4 border-green-200">
                                            <button 
                                                onClick={resetStepForm} 
                                                className="bg-gray-300 hover:bg-gray-400 px-4 py-2 rounded-lg text-gray-700 font-medium transition-colors disabled:opacity-50"
                                                disabled={isAddingStep}
                                            >
                                                Reset Form
                                            </button>
                                            {/* UPDATED ADD STEP BUTTON with Loading */}
                                            <button 
                                                onClick={addStep} 
                                                disabled={isAddingStep}
                                                className="bg-green-600 hover:bg-green-700 transition-colors text-white px-5 py-2 rounded-lg font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isAddingStep ? <LoaderIcon className="w-5 h-5" /> : "Add Step to Campaign"}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Steps List */}
                                    <div>
                                        <h4 className="font-bold text-lg mb-3 text-gray-700">Campaign Steps (Sequence)</h4>
                                        <div className="space-y-3">
                                            {steps.length === 0 && <div className="text-gray-500 p-4 border rounded-lg text-center">No steps defined for this campaign.</div>}
                                            {steps.map((s) => (
                                                <div key={s._id || `${s.sequence}-${s.type}`} className="bg-gray-50 p-4 rounded-lg border border-gray-200 shadow-sm flex justify-between items-center">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="font-semibold text-gray-800">
                                                            <span className="text-blue-600 mr-2">Step #{s.sequence}</span> — <span className="capitalize">{s.type}</span>
                                                        </div>
                                                        <div className="text-sm text-gray-600 truncate">
                                                            {s.type === 'template'
                                                                ? `Template: ${s.templateName} (${s.language})`
                                                                : s.type === 'media'
                                                                    ? `Media URL: ${s.mediaUrl.substring(0, 50)}...`
                                                                    : `Message: ${s.body ? s.body.substring(0, 50) + '...' : 'No message body'}`}
                                                        </div>
                                                        <div className="text-xs text-orange-500 mt-1">
                                                            ⏳ Delay: <span className="font-bold">{s.delayDays || 0}</span> days after previous step.
                                                        </div>
                                                    </div>
                                                    
                                                    {s._id && (
                                                        <button 
                                                            onClick={() => openStepDeleteModal(s._id)} 
                                                            className="bg-red-100 text-red-600 hover:bg-red-200 p-2 rounded-lg ml-4 transition-colors"
                                                            disabled={isDeleting || isAddingStep}
                                                        >
                                                            <TrashIcon className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                </div>
                            )}
                        </div>
                    </div>
                </main>
                
                {/* --- CAMPAIGN DELETE MODAL --- */}
                <Modal
                    isOpen={campaignModal.isOpen}
                    onClose={() => setCampaignModal({ isOpen: false, campaignId: null })}
                    onConfirm={deleteCampaign}
                    isConfirming={isDeleting && campaignModal.campaignId === campaignModal.campaignId}
                    title="Confirm Campaign Deletion"
                    message={`Are you absolutely sure you want to delete the campaign: "${campaigns.find(c => c._id === campaignModal.campaignId)?.name || 'Campaign'}"? This action cannot be undone and will delete all steps and logs associated with it.`}
                />

                {/* --- STEP DELETE MODAL --- */}
                <Modal
                    isOpen={stepModal.isOpen}
                    onClose={() => setStepModal({ isOpen: false, stepId: null })}
                    onConfirm={deleteStep}
                    isConfirming={isDeleting && stepModal.stepId === stepModal.stepId}
                    title="Confirm Step Deletion"
                    message={`Are you absolutely sure you want to delete this step (ID: ${stepModal.stepId?.substring(0, 10)}...)? This action cannot be undone.`}
                />

                {/* --- TOAST NOTIFICATION --- */}
                <Toast 
                    message={toast.message} 
                    type={toast.type} 
                    onClose={() => setToast({ message: '', type: '' })} 
                />
            </div>
        </div>
    );
}