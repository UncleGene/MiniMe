Rails.application.routes.draw do
  resources :items, only: %i[index show] do
    member do
      post :reserve
      post :restock
    end
  end
  root "items#index"
end
