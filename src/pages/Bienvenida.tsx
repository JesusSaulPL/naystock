import React, { useEffect } from 'react';
import { IonContent, IonPage } from '@ionic/react';
import { useHistory } from 'react-router-dom'; // Importamos useHistory

const Bienvenida: React.FC = () => {
  // Inicializamos el historial de React Router
  const history = useHistory();

  useEffect(() => {
    const timer = setTimeout(() => {
      // Usamos history.replace para cambiar la vista sin dejar rastro en el historial
      history.replace('/login'); 
    }, 3000);

    return () => clearTimeout(timer);
  }, [history]);

  return (
    <IonPage>
      <IonContent className="bienvenida-content" scrollY={false}>
        
        {/* Contenedor principal */}
        <div className="bienvenida-background">
          {/* Formas moradas */}
          <div className="bg-shape shape-top-left-back"></div>
          <div className="bg-shape shape-top-left-front"></div>
          <div className="bg-shape shape-top-right"></div>
          <div className="bg-shape shape-mid-left-top"></div>
          <div className="bg-shape shape-mid-left-bottom"></div>
          <div className="bg-shape shape-mid-right"></div>
          <div className="bg-shape shape-bottom"></div>

          {/* Contenedor central */}
          <div className="content-container">
            <div className="logo-box">
              <div className="flex-row">
                <div className="css-logo">
                  <div className="n-left"></div>
                  <div className="n-diagonal"></div>
                  <div className="n-right"></div>
                </div>
                <h1 className="logo-text">NayStock</h1>
              </div>
            </div>
            <h2 className="subtitle-text">Tu inventario simple</h2>
          </div>
        </div>

      </IonContent>
    </IonPage>
  );
};

export default Bienvenida;