import {inventoryForSale} from '../services/records';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

import { loadVenues } from '../services/catalogue';

const LocationContext = createContext();

export const LocationProvider = ({ children }) => {
    const { pathname } = useLocation();
    const showMenu = pathname === '/' || pathname === '/menu';
    const [locations, setLocations] = useState([]);
    const [activeLocation, setActiveLocation] = useState(null);
    const [inventory, setInventory] = useState({}); // { productID: stockCount }
    const [loading, setLoading] = useState(true);

    // 1. Lokasyonları Çek
    useEffect(() => {
        if (!showMenu) return;
        let active = true;
        const fetchLocations = async () => {
            try {
                if (!db) return;
                const list = await loadVenues();
                if (!active) return;
                setLocations(list);

                // Varsayılan olarak ilkini seç (veya localStorage'dan al)
                if (list.length > 0) {
                    let savedLocId;
                    try { savedLocId = localStorage.getItem("beecup_active_location"); } catch { /* optional */ }
                    const savedLoc = list.find(l => l.id === savedLocId);
                    setActiveLocation(savedLoc || list[0]);
                }
                setLoading(false);
            } catch (err) {
                console.error("Lokasyon hatası:", err);
                setLoading(false);
            }
        };

        fetchLocations();
        return () => { active = false; };
    }, [showMenu]);

    // 2. Seçili Lokasyona Göre Envanter Dinle
    useEffect(() => {
        if (!showMenu || !activeLocation || !db) return;

        // Seçimi kaydet
        try { localStorage.setItem("beecup_active_location", activeLocation.id); } catch { /* optional */ }

        setInventory({});
        const locationRef = doc(db, "locations", activeLocation.id);

        // Real-time listener
        const unsubscribe = onSnapshot(locationRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                setInventory(inventoryForSale(data));
            } else {
                setInventory({});
            }
        }, () => setInventory({}));

        return () => unsubscribe();
    }, [activeLocation, showMenu]);

    const selectLocation = (loc) => {
        setActiveLocation(loc);
    };

    return (
        <LocationContext.Provider value={{ locations, activeLocation, selectLocation, inventory, loading }}>
            {children}
        </LocationContext.Provider>
    );
};

export const useStoreLocation = () => useContext(LocationContext);
