import React, { useEffect } from 'react';
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar, useIonRouter } from '@ionic/react';

const Mensaje: React.FC = () => {
  const router = useIonRouter();

  useEffect(() => {
    // Muestra el mensaje por 2 segundos (2000 ms) y luego redirige a /home
    const timer = setTimeout(() => {
      router.push('/home', 'forward', 'replace');
    }, 2000);

    // Limpia el temporizador si el usuario sale antes
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <IonPage className="mensaje-page">
      {/* Header personalizado estilo NayStock */}
      <IonHeader className="ion-no-border custom-header">
        <IonToolbar className="custom-toolbar">
          <IonTitle className="header-title">NayStock</IonTitle>
        </IonToolbar>
      </IonHeader>

      {/* Contenido principal centrado */}
      <IonContent className="custom-content ion-padding">
        <div className="center-container">
          <div className="welcome-pill">
            <span className="welcome-text">¡Bienvenid@ a NayStock!</span>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Mensaje;